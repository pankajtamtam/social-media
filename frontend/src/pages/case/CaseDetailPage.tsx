import { Avatar, Box, Button, Card, CardContent, Chip, Divider, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { PriorityBadge, StatusBadge, ReplyStatusBadge } from '@/components/common/StatusBadge';
import { PlatformChip } from '@/components/common/PlatformChip';
import { SlaIndicator } from '@/components/common/SlaIndicator';
import {
  useCase, useCaseNotes, useCaseReplies, useAddNote, useUpdateCase, useEscalateCase,
  useResolveCase, useCloseCase, useReopenCase, useAssignCase,
  useCreateReply, useUpdateReply, useSubmitReply, useApproveReply, useRejectReply, usePublishReply,
  useTemplates, useUsers, useToast, useDebounce,
} from '@/hooks';
import { fmtDateTime, fmtRelative } from '@/utils/format';
import type { CasePriority, CaseStatus } from '@/api/types';
import { useAuthStore } from '@/store';

const STATUSES: CaseStatus[] = ['NEW','ASSIGNED','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'];
const PRIORITIES: CasePriority[] = ['CRITICAL','HIGH','MEDIUM','LOW'];

export function CaseDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const toast = useToast();
  const me = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const { data: c, isLoading } = useCase(id);
  const { data: notes = [] } = useCaseNotes(id);
  const { data: replies = [] } = useCaseReplies(id);
  const { data: templatesList = [] } = useTemplates();
  const { data: usersList } = useUsers({ pageSize: 100 });

  const updateCase   = useUpdateCase();
  const escalate     = useEscalateCase();
  const resolve      = useResolveCase();
  const closeCase    = useCloseCase();
  const reopen       = useReopenCase();
  const assign       = useAssignCase();
  const addNote      = useAddNote();
  const createReply  = useCreateReply();
  const updateReply  = useUpdateReply();
  const submitReply  = useSubmitReply();
  const approveReply = useApproveReply();
  const rejectReply  = useRejectReply();
  const publishReply = usePublishReply();

  const [noteBody, setNoteBody] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [templateId, setTemplateId] = useState<number | ''>('');
  const debouncedReply = useDebounce(replyBody, 400); // for autosave hook later
  void debouncedReply;

  const agents = useMemo(() => usersList?.data ?? [], [usersList]);

  if (isLoading || !c) return <LoadingState />;

  async function handler<T>(p: Promise<T>, successMsg: string) {
    try { await p; toast.success(successMsg); }
    catch (e) { toast.error(e); }
  }

  function pickTemplate(tid: number | '') {
    setTemplateId(tid);
    if (tid === '') return;
    const t = templatesList.find((x) => x.id === tid);
    if (t) setReplyBody(t.body);
  }

  return (
    <Box>
      <PageHeader
        title={c.caseNumber}
        subtitle={`Created ${fmtRelative(c.createdAt)} · Updated ${fmtRelative(c.updatedAt)}`}
        actions={
          <>
            {hasPermission('case:escalate') && <Button onClick={() => handler(escalate.mutateAsync(id), 'Escalated')}>Escalate</Button>}
            {hasPermission('case:resolve') && c.status !== 'RESOLVED' && <Button color="success" variant="contained" onClick={() => handler(resolve.mutateAsync(id), 'Resolved')}>Resolve</Button>}
            {hasPermission('case:close')   && c.status !== 'CLOSED'   && <Button onClick={() => handler(closeCase.mutateAsync(id), 'Closed')}>Close</Button>}
            {hasPermission('case:reopen')  && (c.status === 'CLOSED' || c.status === 'RESOLVED') && <Button onClick={() => handler(reopen.mutateAsync(id), 'Reopened')}>Reopen</Button>}
          </>
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2 }}>
        {/* LEFT: original message + actions */}
        <Box>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                {c.platform && <PlatformChip code={c.platform.code} />}
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
                <SlaIndicator dueAt={c.slaFirstResponseDueAt} label="1st response" />
                <SlaIndicator dueAt={c.slaResolutionDueAt}    label="Resolution" />
              </Stack>
              <Divider sx={{ my: 1.5 }} />
              <Stack direction="row" spacing={2} alignItems="flex-start">
                <Avatar src={c.customer?.avatarUrl ?? undefined} sx={{ width: 40, height: 40 }}>
                  {(c.customer?.displayName ?? '?').charAt(0)}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="body2" fontWeight={600}>{c.customer?.displayName ?? c.customer?.handle}</Typography>
                  <Typography variant="caption" color="text.secondary">{fmtDateTime(c.mention?.postedAt)}</Typography>
                  <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{c.mention?.content}</Typography>
                  {c.mention?.attachments?.map((a) => (
                    <Chip key={a.id} label={a.type} component="a" href={a.url} target="_blank" rel="noreferrer" clickable sx={{ mt: 1, mr: 1 }} />
                  ))}
                </Box>
              </Stack>
            </CardContent>
          </Card>

          {/* Reply composer */}
          {hasPermission('reply:create') && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h4" sx={{ mb: 1.5 }}>Reply</Typography>
                <Stack spacing={2}>
                  <TextField select label="Template" value={templateId} onChange={(e) => pickTemplate(e.target.value === '' ? '' : Number(e.target.value))} fullWidth size="small">
                    <MenuItem value=""><em>— Start blank —</em></MenuItem>
                    {templatesList.map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
                  </TextField>
                  <TextField multiline rows={5} value={replyBody} onChange={(e) => setReplyBody(e.target.value)} placeholder="Write your reply — agent-authored, no AI generation." />
                  <Stack direction="row" justifyContent="flex-end" spacing={1}>
                    <Button onClick={() => handler(createReply.mutateAsync({ caseId: id, body: replyBody, templateId: templateId || undefined }).then(() => setReplyBody('')), 'Draft saved')} disabled={!replyBody.trim()}>Save draft</Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          )}

          {/* Replies thread */}
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h4" sx={{ mb: 1.5 }}>Replies</Typography>
              {replies.length === 0 && <Typography color="text.secondary">No replies yet.</Typography>}
              <Stack spacing={1.5}>
                {replies.map((r) => (
                  <Card key={r.id} variant="outlined">
                    <CardContent>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, flexWrap: 'wrap', gap: 1 }}>
                        <Typography variant="body2" fontWeight={600}>{r.author?.firstName} {r.author?.lastName}</Typography>
                        <ReplyStatusBadge status={r.status} />
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>{fmtRelative(r.createdAt)}</Typography>
                      </Stack>
                      <Typography sx={{ whiteSpace: 'pre-wrap' }} dangerouslySetInnerHTML={{ __html: r.body }} />
                      {r.rejectionReason && <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>Rejected: {r.rejectionReason}</Typography>}
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        {r.status === 'DRAFT' && r.authorId === me?.id && (
                          <>
                            <Button size="small" onClick={() => handler(submitReply.mutateAsync({ caseId: id, replyId: r.id }), 'Submitted for approval')}>Submit</Button>
                            <Button size="small" onClick={() => handler(updateReply.mutateAsync({ caseId: id, replyId: r.id, body: r.body + ' ' }), 'Updated')}>Touch</Button>
                          </>
                        )}
                        {r.status === 'PENDING_APPROVAL' && hasPermission('reply:approve') && (
                          <>
                            <Button size="small" color="success" onClick={() => handler(approveReply.mutateAsync({ caseId: id, replyId: r.id }), 'Approved')}>Approve</Button>
                            <Button size="small" color="error"   onClick={() => {
                              const reason = window.prompt('Reason for rejection?') ?? '';
                              if (reason) handler(rejectReply.mutateAsync({ caseId: id, replyId: r.id, reason }), 'Rejected');
                            }}>Reject</Button>
                          </>
                        )}
                        {r.status === 'APPROVED' && hasPermission('reply:publish') && (
                          <Button size="small" variant="contained" onClick={() => handler(publishReply.mutateAsync({ caseId: id, replyId: r.id }), 'Published')}>Publish</Button>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardContent>
              <Typography variant="h4" sx={{ mb: 1.5 }}>Internal notes</Typography>
              <Stack spacing={1.5}>
                {notes.map((n) => (
                  <Box key={n.id} sx={{ borderLeft: '3px solid', borderColor: 'divider', pl: 2 }}>
                    <Typography variant="body2" fontWeight={600}>{n.author?.firstName} {n.author?.lastName}</Typography>
                    <Typography variant="caption" color="text.secondary">{fmtRelative(n.createdAt)}</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap', mt: 0.5 }}>{n.body}</Typography>
                  </Box>
                ))}
                {hasPermission('note:create') && (
                  <Stack spacing={1}>
                    <TextField multiline rows={2} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Add internal note…" />
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Button onClick={() => handler(addNote.mutateAsync({ id, body: noteBody, isInternal: true }).then(() => setNoteBody('')), 'Note added')} disabled={!noteBody.trim()}>Add note</Button>
                    </Box>
                  </Stack>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Box>

        {/* RIGHT: meta + actions */}
        <Box>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h4" sx={{ mb: 2 }}>Status & priority</Typography>
              <Stack spacing={2}>
                <TextField select size="small" label="Status" value={c.status} onChange={(e) => handler(updateCase.mutateAsync({ id, body: { status: e.target.value as CaseStatus } }), 'Status updated')} disabled={!hasPermission('case:update')}>
                  {STATUSES.map((s) => <MenuItem key={s} value={s}>{s.replaceAll('_', ' ')}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="Priority" value={c.priority} onChange={(e) => handler(updateCase.mutateAsync({ id, body: { priority: e.target.value as CasePriority } }), 'Priority updated')} disabled={!hasPermission('case:update')}>
                  {PRIORITIES.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                </TextField>
                {hasPermission('case:assign') && (
                  <TextField select size="small" label="Assigned to" value={c.assignedToId ?? ''} onChange={(e) => handler(assign.mutateAsync({ id, assignedToId: e.target.value }), 'Assigned')}>
                    <MenuItem value=""><em>— unassigned —</em></MenuItem>
                    {agents.map((u) => <MenuItem key={u.id} value={u.id}>{u.firstName} {u.lastName}</MenuItem>)}
                  </TextField>
                )}
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h4" sx={{ mb: 2 }}>Customer</Typography>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar src={c.customer?.avatarUrl ?? undefined} sx={{ width: 48, height: 48 }}>{(c.customer?.displayName ?? '?').charAt(0)}</Avatar>
                <Box>
                  <Typography variant="body1" fontWeight={600}>{c.customer?.displayName}</Typography>
                  {c.customer?.handle && <Typography variant="caption" color="text.secondary" display="block">@{c.customer.handle}</Typography>}
                  {c.customer?.email   && <Typography variant="caption" color="text.secondary" display="block">{c.customer.email}</Typography>}
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}
