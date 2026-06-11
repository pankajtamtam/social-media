import { Box, Stack, Typography } from '@mui/material';

interface Props { title: string; subtitle?: string; actions?: React.ReactNode }

export function PageHeader({ title, subtitle, actions }: Props) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
      <Box>
        <Typography variant="h2">{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1 }}>{actions}</Box>}
    </Stack>
  );
}
