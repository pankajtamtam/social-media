import { Chip } from '@mui/material';
import { tokens } from '@/theme/palette';
import type { CasePriority, CaseStatus, Sentiment, ReplyStatus } from '@/api/types';

export function StatusBadge({ status }: { status: CaseStatus }) {
  const color = tokens.status[status];
  return <Chip size="small" label={status.replaceAll('_', ' ')} sx={{ bgcolor: `${color}22`, color, fontWeight: 600 }} />;
}

export function PriorityBadge({ priority }: { priority: CasePriority }) {
  const color = tokens.priority[priority];
  return <Chip size="small" label={priority} sx={{ bgcolor: `${color}22`, color, fontWeight: 600 }} />;
}

export function SentimentBadge({ sentiment }: { sentiment: Sentiment }) {
  const color = tokens.sentiment[sentiment];
  return <Chip size="small" label={sentiment} sx={{ bgcolor: `${color}22`, color, fontWeight: 600 }} />;
}

export function ReplyStatusBadge({ status }: { status: ReplyStatus }) {
  const palette: Record<ReplyStatus, string> = {
    DRAFT: '#64748b', PENDING_APPROVAL: '#f59e0b', APPROVED: '#0ea5e9',
    REJECTED: '#dc2626', PUBLISHED: '#16a34a', FAILED: '#dc2626',
  };
  const color = palette[status];
  return <Chip size="small" label={status.replaceAll('_', ' ')} sx={{ bgcolor: `${color}22`, color, fontWeight: 600 }} />;
}
