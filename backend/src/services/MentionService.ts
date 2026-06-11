import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import { prisma } from '../config';
import { AppError } from '../errors';
import { MentionRepository, CustomerRepository, CaseRepository, SlaRepository, PlatformRepository } from '../repositories';
import { paged } from '../utils/pagination';
import { generateCaseNumber } from '../utils/case-number';
import { addMinutes } from '../utils/dates';
import { writeAudit } from '../middlewares/audit';
import type { PageParams } from '../types';
import type { IngestedMention } from '../connectors';

export const MentionService = {
  list(filters: Parameters<typeof MentionRepository.list>[0], page: PageParams) {
    return MentionRepository.list(filters, page).then(([rows, total]) => paged(rows, total, page));
  },

  async get(id: bigint) {
    const m = await MentionRepository.findById(id);
    if (!m) throw AppError.notFound('Mention not found');
    return m;
  },

  /**
   * Ingest a batch of normalised mentions from a connector. Idempotent on
   * (platformId, externalId). Optionally auto-promotes negative-sentiment
   * mentions to cases.
   */
  async ingest(platformCode: string, mentions: IngestedMention[]): Promise<{ created: number; skipped: number; cases: number }> {
    const platform = await PlatformRepository.findByCode(platformCode);
    if (!platform) throw AppError.notFound(`Unknown platform: ${platformCode}`);

    let created = 0;
    let skipped = 0;
    let casesCreated = 0;

    for (const m of mentions) {
      const existing = await MentionRepository.findByPlatformExternal(platform.id, m.externalId);
      if (existing) { skipped++; continue; }

      const customer = await CustomerRepository.upsertFromIngest(platform.id, {
        ...m.customer,
        metadata: m.customer.metadata as Prisma.InputJsonValue | undefined,
      });

      const mention = await MentionRepository.create({
        externalId:     m.externalId,
        content:        m.content,
        sentiment:      m.sentiment ?? 'UNKNOWN',
        sentimentScore: m.sentimentScore != null ? new Prisma.Decimal(m.sentimentScore) : null,
        language:       m.language,
        sourceUrl:      m.sourceUrl,
        postedAt:       m.postedAt,
        rawPayload:     (m.rawPayload ?? null) as Prisma.InputJsonValue,
        platform: { connect: { id: platform.id } },
        customer: { connect: { id: customer.id } },
      });
      created++;

      for (const att of m.attachments ?? []) {
        await MentionRepository.createAttachment({
          mention:  { connect: { id: mention.id } },
          type:     att.type,
          url:      att.url,
          mimeType: att.mimeType,
          sizeBytes: att.sizeBytes,
          width:    att.width,
          height:   att.height,
        });
      }

      // Auto-promote negative mentions to cases
      const shouldPromote = (m.sentiment ?? 'UNKNOWN') === 'NEGATIVE';
      if (shouldPromote) {
        await createCaseFromMention(mention.id, platform.id, customer.id, 'HIGH', null);
        casesCreated++;
      }
    }

    return { created, skipped, cases: casesCreated };
  },

  async promote(mentionId: bigint, req: Request) {
    const mention = await MentionRepository.findById(mentionId);
    if (!mention) throw AppError.notFound('Mention not found');
    if (mention.case) throw AppError.conflict('Mention already has a case');
    const created = await createCaseFromMention(mention.id, mention.platformId, mention.customerId, 'MEDIUM', req.user?.id ?? null);
    await writeAudit(req, { action: 'case.created_from_mention', entityType: 'case', entityId: created.id, after: { mentionId: mention.id.toString() } });
    return CaseRepository.findById(created.id);
  },
};

async function createCaseFromMention(mentionId: bigint, platformId: number, customerId: bigint, priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW', createdById: bigint | null) {
  const caseNumber = await generateCaseNumber();
  const sla = await SlaRepository.findPolicyForCase(platformId, priority);
  const now = new Date();

  return prisma.case.create({
    data: {
      caseNumber,
      mention:   { connect: { id: mentionId } },
      platform:  { connect: { id: platformId } },
      customer:  { connect: { id: customerId } },
      status:    'NEW',
      priority,
      ...(sla ? {
        slaPolicy: { connect: { id: sla.id } },
        slaFirstResponseDueAt: addMinutes(now, sla.firstResponseMinutes),
        slaResolutionDueAt:    addMinutes(now, sla.resolutionMinutes),
      } : {}),
      ...(createdById ? { createdBy: { connect: { id: createdById } } } : {}),
    },
  });
}
