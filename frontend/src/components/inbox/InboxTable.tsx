import { Avatar, Box, Checkbox, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import type { Case, Paged } from '@/api/types';
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge';
import { PlatformChip } from '@/components/common/PlatformChip';
import { SlaIndicator } from '@/components/common/SlaIndicator';
import { fmtRelative } from '@/utils/format';

interface Props {
  data: Paged<Case> | undefined;
  page: number;
  pageSize: number;
  selected: string[];
  onSelectionChange: (ids: string[]) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function InboxTable({ data, page, pageSize, selected, onSelectionChange, onPageChange, onPageSizeChange }: Props) {
  const nav = useNavigate();
  const rows = data?.data ?? [];
  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const someSelected = rows.some((r) => selected.includes(r.id));

  function toggleAll() {
    if (allSelected) onSelectionChange(selected.filter((id) => !rows.some((r) => r.id === id)));
    else onSelectionChange([...new Set([...selected, ...rows.map((r) => r.id)])]);
  }
  function toggle(id: string) {
    onSelectionChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }

  return (
    <Paper>
      <TableContainer>
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox indeterminate={someSelected && !allSelected} checked={allSelected} onChange={toggleAll} />
              </TableCell>
              <TableCell>Case</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Platform</TableCell>
              <TableCell>Assigned</TableCell>
              <TableCell>SLA</TableCell>
              <TableCell>Updated</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id} hover sx={{ cursor: 'pointer' }} onClick={() => nav(`/inbox/${c.id}`)}>
                <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={selected.includes(c.id)} onChange={() => toggle(c.id)} />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>{c.caseNumber}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', maxWidth: 360 }}>
                    {c.mention?.content}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Avatar src={c.customer?.avatarUrl ?? undefined} sx={{ width: 28, height: 28 }}>
                      {(c.customer?.displayName ?? c.customer?.handle ?? '?').charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                      <Typography variant="body2">{c.customer?.displayName ?? c.customer?.handle ?? 'Unknown'}</Typography>
                      {c.customer?.handle && c.customer?.displayName && (
                        <Typography variant="caption" color="text.secondary">@{c.customer.handle}</Typography>
                      )}
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell><StatusBadge status={c.status} /></TableCell>
                <TableCell><PriorityBadge priority={c.priority} /></TableCell>
                <TableCell>{c.platform && <PlatformChip code={c.platform.code} />}</TableCell>
                <TableCell>
                  {c.assignedTo
                    ? <Typography variant="body2">{c.assignedTo.firstName} {c.assignedTo.lastName}</Typography>
                    : <Typography variant="caption" color="text.secondary">—</Typography>}
                </TableCell>
                <TableCell><SlaIndicator dueAt={c.slaFirstResponseDueAt} label="1st" /></TableCell>
                <TableCell>
                  <Typography variant="caption" color="text.secondary">{fmtRelative(c.updatedAt)}</Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={data?.meta.total ?? 0}
        page={page - 1}
        rowsPerPage={pageSize}
        onPageChange={(_e, p) => onPageChange(p + 1)}
        onRowsPerPageChange={(e) => onPageSizeChange(Number(e.target.value))}
        rowsPerPageOptions={[10, 20, 50, 100]}
      />
    </Paper>
  );
}
