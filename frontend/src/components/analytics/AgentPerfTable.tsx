import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { fmtNumber, fmtPercent } from '@/utils/format';

interface Row { userId: string; name: string; email?: string; total: number; resolved: number; resolutionRate: number }

export function AgentPerfTable({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return <Typography color="text.secondary">No data for the selected range.</Typography>;
  return (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Agent</TableCell>
            <TableCell align="right">Total cases</TableCell>
            <TableCell align="right">Resolved</TableCell>
            <TableCell align="right">Resolution %</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.userId} hover>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>{r.name}</Typography>
                {r.email && <Typography variant="caption" color="text.secondary">{r.email}</Typography>}
              </TableCell>
              <TableCell align="right">{fmtNumber(r.total)}</TableCell>
              <TableCell align="right">{fmtNumber(r.resolved)}</TableCell>
              <TableCell align="right">{fmtPercent(r.resolutionRate)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
