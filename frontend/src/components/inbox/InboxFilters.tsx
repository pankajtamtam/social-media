import { Box, Chip, MenuItem, Stack, TextField, Switch, FormControlLabel } from '@mui/material';
import type { CaseFilters } from '@/api/cases';
import type { CasePriority, CaseStatus, PlatformCode } from '@/api/types';

const STATUSES: CaseStatus[] = ['NEW','ASSIGNED','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'];
const PRIORITIES: CasePriority[] = ['CRITICAL','HIGH','MEDIUM','LOW'];

interface Props {
  filters: CaseFilters;
  onChange: (next: CaseFilters) => void;
  platforms?: Array<{ id: number; code: PlatformCode | string; name: string }>;
}

export function InboxFilters({ filters, onChange, platforms = [] }: Props) {
  const set = <K extends keyof CaseFilters>(key: K, value: CaseFilters[K]) =>
    onChange({ ...filters, [key]: value, page: 1 });

  const toggleArray = <T extends string | number>(arr: T[] = [], v: T): T[] =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
        <TextField
          size="small" label="Search" placeholder="Case #, content, customer…"
          value={filters.search ?? ''} onChange={(e) => set('search', e.target.value || undefined)}
          sx={{ minWidth: 260 }}
        />
        <TextField
          size="small" select label="Assignment"
          value={filters.assignedTo === 'unassigned' ? 'unassigned' : 'all'}
          onChange={(e) => set('assignedTo', e.target.value === 'unassigned' ? 'unassigned' : undefined)}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="unassigned">Unassigned</MenuItem>
        </TextField>
        <FormControlLabel
          control={<Switch checked={!!filters.slaAtRisk} onChange={(_, c) => set('slaAtRisk', c || undefined)} />}
          label="SLA at risk"
        />
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ fontSize: 12, color: 'text.secondary', alignSelf: 'center', mr: 1 }}>Status:</Box>
        {STATUSES.map((s) => (
          <Chip key={s}
            label={s.replaceAll('_', ' ')}
            size="small"
            color={filters.status?.includes(s) ? 'primary' : 'default'}
            variant={filters.status?.includes(s) ? 'filled' : 'outlined'}
            onClick={() => set('status', toggleArray(filters.status ?? [], s))}
          />
        ))}
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ fontSize: 12, color: 'text.secondary', alignSelf: 'center', mr: 1 }}>Priority:</Box>
        {PRIORITIES.map((p) => (
          <Chip key={p}
            label={p}
            size="small"
            color={filters.priority?.includes(p) ? 'primary' : 'default'}
            variant={filters.priority?.includes(p) ? 'filled' : 'outlined'}
            onClick={() => set('priority', toggleArray(filters.priority ?? [], p))}
          />
        ))}
      </Stack>

      {platforms.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ fontSize: 12, color: 'text.secondary', alignSelf: 'center', mr: 1 }}>Platform:</Box>
          {platforms.map((pl) => (
            <Chip key={pl.id}
              label={pl.name}
              size="small"
              color={filters.platformId?.includes(pl.id) ? 'primary' : 'default'}
              variant={filters.platformId?.includes(pl.id) ? 'filled' : 'outlined'}
              onClick={() => set('platformId', toggleArray(filters.platformId ?? [], pl.id))}
            />
          ))}
        </Stack>
      )}
    </Box>
  );
}
