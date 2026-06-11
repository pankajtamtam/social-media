import React from 'react';
import { Alert, Box, Button, Typography } from '@mui/material';

interface State { err: Error | null }
interface Props { children: React.ReactNode }

export class ErrorBoundary extends React.Component<Props, State> {
  override state: State = { err: null };

  static getDerivedStateFromError(err: Error): State { return { err }; }

  override componentDidCatch(err: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught', err, info);
  }

  override render(): React.ReactNode {
    if (!this.state.err) return this.props.children;
    return (
      <Box sx={{ p: 4, maxWidth: 720, mx: 'auto' }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="h6">Something went wrong</Typography>
          <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{this.state.err.message}</Typography>
        </Alert>
        <Button variant="contained" onClick={() => location.reload()}>Reload</Button>
      </Box>
    );
  }
}
