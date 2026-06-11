import { Chip, Tooltip } from '@mui/material';
import AlarmIcon from '@mui/icons-material/Alarm';
import { fmtRelative, minutesUntil } from '@/utils/format';

export function SlaIndicator({ dueAt, label = 'SLA' }: { dueAt: string | null | undefined; label?: string }) {
  if (!dueAt) return null;
  const minutes = minutesUntil(dueAt);
  if (minutes === null) return null;

  let color = '#16a34a';
  let text  = `${label}: ${fmtRelative(dueAt)}`;
  if (minutes < 0) { color = '#dc2626'; text = `${label} breached ${fmtRelative(dueAt)}`; }
  else if (minutes < 30) color = '#f59e0b';

  return (
    <Tooltip title={text}>
      <Chip size="small" icon={<AlarmIcon fontSize="small" />} label={text} sx={{ bgcolor: `${color}22`, color, fontWeight: 600 }} />
    </Tooltip>
  );
}
