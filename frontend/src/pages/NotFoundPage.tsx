import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh', textAlign: 'center', p: 4 }}>
      <Box>
        <Typography variant="h1" sx={{ fontSize: 96, fontWeight: 800, color: 'primary.main' }}>404</Typography>
        <Typography variant="h3" sx={{ mb: 1 }}>Page not found</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>The page you're looking for doesn't exist.</Typography>
        <Button component={RouterLink} to="/" variant="contained">Back to dashboard</Button>
      </Box>
    </Box>
  );
}
