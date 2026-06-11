import { Card, CardContent, Typography } from '@mui/material';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { tokens } from '@/theme/palette';
import type { PlatformCode } from '@/api/types';

interface Props { data: Array<{ platformCode: string; platformName: string; count: number }> }

export function PlatformChart({ data }: Props) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="h4" sx={{ mb: 2 }}>Mentions by platform (30d)</Typography>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
            <XAxis dataKey="platformName" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count">
              {data.map((d) => (<Cell key={d.platformCode} fill={tokens.platform[d.platformCode as PlatformCode] ?? '#0ea5e9'} />))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
