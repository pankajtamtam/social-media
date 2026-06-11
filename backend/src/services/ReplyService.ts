import type { Request } from 'express';
import { prisma } from '../config';
import { AppError } from '../errors';
import { ReplyRepository, CaseRepository, NotificationRepository, TemplateRepository } from '../repositories';
import { sanitizeHtml, renderTemplate } from '../utils/sanitize';
import { writeAudit } from '../middlewares/audit';
import { getConnector } from '../connectors';

export const ReplyService = {
  list(caseId: bigint) {
    return ReplyRepository.listByCase(caseId);
  },

  async create(caseId: bigint, body: string, templateId: number | undefined, variables: Record<string, string> | undefined, req: Request) {
    if (!req.user) throw AppError.unauthorized();
    const c = await CaseRepository.findById(caseId);
    if (!c) throw AppError.notFound('Case not found');

    let renderedBody = body;
    if (templateId) {
      const tpl = await TemplateRepository.findById(templateId);
      if (!tpl || !tpl.isActive) throw AppError.badRequest('Template not found or inactive');
      renderedBody = renderTemplate(tpl.body, variables ?? {});
    }
    renderedBody = sanitizeHtml(renderedBody.trim());
    if (!renderedBody) throw AppError.badRequest('Reply body cannot be empty');

    const reply = await ReplyRepository.create({
      case:     { connect: { id: caseId } },
      author:   { connect: { id: req.user.id } },
      template: templateId ? { connect: { id: templateId } } : undefined,
      body:     renderedBody,
      status:   'DRAFT',
    });
    await writeAudit(req, { action: 'reply.created', entityType: 'reply', entityId: reply.id, after: { caseId: caseId.toString(), status: 'DRAFT' } });
    return ReplyRepository.findById(reply.id);
  },

  async update(replyId: bigint, body: string | undefined, req: Request) {
    const reply = await ReplyRepository.findById(replyId);
    if (!reply) throw AppError.notFound('Reply not found');
    if (reply.status !== 'DRAFT') throw AppError.badRequest('Only DRAFT replies can be edited');
    if (req.user && reply.authorId !== req.user.id) throw AppError.forbidden('You can only edit your own drafts');

    const cleaned = body !== undefined ? sanitizeHtml(body.trim()) : undefined;
    const updated = await ReplyRepository.update(replyId, cleaned !== undefined ? { body: cleaned } : {});
    await writeAudit(req, { action: 'reply.updated', entityType: 'reply', entityId: replyId, after: { status: updated.status } });
    return ReplyRepository.findById(replyId);
  },

  async submit(replyId: bigint, req: Request) {
    const reply = await ReplyRepository.findById(replyId);
    if (!reply) throw AppError.notFound('Reply not found');
    if (reply.status !== 'DRAFT') throw AppError.badRequest('Only DRAFT replies can be submitted');

    await ReplyRepository.transition(replyId, 'PENDING_APPROVAL', { submittedAt: new Date() });

    // Notify all supervisors
    const supervisors = await prisma.user.findMany({
      where: { status: 'ACTIVE', userRoles: { some: { role: { name: 'SUPERVISOR' } } } },
      select: { id: true },
    });
    for (const s of supervisors) {
      await NotificationRepository.create({
        user:  { connect: { id: s.id } },
        type:  'REPLY_PENDING_APPROVAL',
        title: `Reply awaiting approval for case #${reply.case?.caseNumber}`,
        data:  { caseId: reply.caseId.toString(), replyId: reply.id.toString() },
      });
    }

    await writeAudit(req, { action: 'reply.submitted', entityType: 'reply', entityId: replyId });
    return ReplyRepository.findById(replyId);
  },

  async approve(replyId: bigint, req: Request) {
    if (!req.user) throw AppError.unauthorized();
    const reply = await ReplyRepository.findById(replyId);
    if (!reply) throw AppError.notFound('Reply not found');
    if (reply.status !== 'PENDING_APPROVAL') throw AppError.badRequest('Only PENDING_APPROVAL replies can be approved');

    await ReplyRepository.transition(replyId, 'APPROVED', { approver: { connect: { id: req.user.id } }, approvedAt: new Date() });

    await NotificationRepository.create({
      user:  { connect: { id: reply.authorId } },
      type:  'REPLY_APPROVED',
      title: `Your reply on case ${reply.case?.caseNumber} was approved`,
      data:  { caseId: reply.caseId.toString(), replyId: reply.id.toString() },
    });

    await writeAudit(req, { action: 'reply.approved', entityType: 'reply', entityId: replyId });
    return ReplyRepository.findById(replyId);
  },

  async reject(replyId: bigint, reason: string, req: Request) {
    if (!req.user) throw AppError.unauthorized();
    const reply = await ReplyRepository.findById(replyId);
    if (!reply) throw AppError.notFound('Reply not found');
    if (reply.status !== 'PENDING_APPROVAL') throw AppError.badRequest('Only PENDING_APPROVAL replies can be rejected');

    await ReplyRepository.transition(replyId, 'REJECTED', { approver: { connect: { id: req.user.id } }, rejectionReason: reason });

    await NotificationRepository.create({
      user:  { connect: { id: reply.authorId } },
      type:  'REPLY_REJECTED',
      title: `Your reply on case ${reply.case?.caseNumber} was rejected`,
      body:  reason,
      data:  { caseId: reply.caseId.toString(), replyId: reply.id.toString() },
    });

    await writeAudit(req, { action: 'reply.rejected', entityType: 'reply', entityId: replyId, after: { reason } });
    return ReplyRepository.findById(replyId);
  },

  /**
   * Publish via the platform connector. On failure, mark FAILED + record reason.
   */
  async publish(replyId: bigint, req: Request) {
    const reply = await ReplyRepository.findById(replyId);
    if (!reply) throw AppError.notFound('Reply not found');
    if (reply.status !== 'APPROVED') throw AppError.badRequest('Only APPROVED replies can be published');
    if (!reply.case) throw AppError.internal('Reply missing case context');

    const fullCase = await CaseRepository.findById(reply.case.id);
    if (!fullCase) throw AppError.internal('Case not found for reply');
    const connector = getConnector(fullCase.platform.code);

    try {
      const result = await connector.publishReply({
        externalCustomerId: fullCase.customer.externalId,
        externalMentionId:  fullCase.mention.externalId,
        body:               reply.body,
      });

      await ReplyRepository.transition(replyId, 'PUBLISHED', {
        publishedAt:    result.postedAt,
        externalPostId: result.externalPostId,
        publishError:   null,
      });

      // Mark first response if not yet set
      if (!fullCase.firstResponseAt) {
        await CaseRepository.update(fullCase.id, { firstResponseAt: result.postedAt });
      }

      await NotificationRepository.create({
        user:  { connect: { id: reply.authorId } },
        type:  'REPLY_PUBLISHED',
        title: `Reply published on case ${fullCase.caseNumber}`,
        data:  { caseId: fullCase.id.toString(), replyId: reply.id.toString(), externalPostId: result.externalPostId },
      });

      await writeAudit(req, { action: 'reply.published', entityType: 'reply', entityId: replyId, after: { externalPostId: result.externalPostId } });
      return ReplyRepository.findById(replyId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown publish error';
      await ReplyRepository.transition(replyId, 'FAILED', { publishError: message.slice(0, 1000) });
      await NotificationRepository.create({
        user:  { connect: { id: reply.authorId } },
        type:  'REPLY_FAILED',
        title: `Reply failed to publish on case ${fullCase.caseNumber}`,
        body:  message,
        data:  { caseId: fullCase.id.toString(), replyId: reply.id.toString() },
      });
      await writeAudit(req, { action: 'reply.publish_failed', entityType: 'reply', entityId: replyId, after: { error: message } });
      throw AppError.internal(`Failed to publish reply: ${message}`);
    }
  },
};
