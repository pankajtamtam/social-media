import { Card, CardContent, Typography, Box } from '@mui/material';

interface Props { label: string; value: string | number; hint?: string; accent?: string }

export function KpiCard({ label, value, hint, accent }: Props) {
  return (
    <Card sx={{ borderLeft: accent ? `4px solid ${accent}` : undefined, height: '100%' }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h2" sx={{ mt: 1, fontWeight: 700 }}>{value}</Typography>
        {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{hint}</Typography>}
        {!hint && <Box sx={{ minHeight: 18 }} />}
      </CardContent>
    </Card>
  );
}
