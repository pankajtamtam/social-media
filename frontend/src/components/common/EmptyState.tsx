import { Box, Typography } from '@mui/material';
import InboxIcon from '@mui/icons-material/Inbox';

interface Props { title: string; message?: string; icon?: React.ReactNode; action?: React.ReactNode }

export function EmptyState({ title, message, icon, action }: Props) {
  return (
    <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
      <Box sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }}>{icon ?? <InboxIcon fontSize="inherit" />}</Box>
      <Typography variant="h6" color="text.primary">{title}</Typography>
      {message && <Typography variant="body2" sx={{ mt: 1 }}>{message}</Typography>}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}
