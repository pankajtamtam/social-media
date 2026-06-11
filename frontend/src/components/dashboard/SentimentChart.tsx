import { Card, CardContent, Typography } from '@mui/material';
import { ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip } from 'recharts';
import { tokens } from '@/theme/palette';
import type { Sentiment } from '@/api/types';

interface Props { data: Array<{ sentiment: Sentiment; count: number }> }

export function SentimentChart({ data }: Props) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="h4" sx={{ mb: 2 }}>Sentiment distribution</Typography>
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={data} dataKey="count" nameKey="sentiment" outerRadius={90}>
              {data.map((d) => (<Cell key={d.sentiment} fill={tokens.sentiment[d.sentiment]} />))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
