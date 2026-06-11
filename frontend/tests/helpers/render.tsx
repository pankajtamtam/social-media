import type { ReactElement } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { SnackbarProvider } from 'notistack';
import { getTheme } from '@/theme';

interface Options extends RenderOptions {
  route?: string;
}

export function renderWithProviders(ui: ReactElement, opts: Options = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <ThemeProvider theme={getTheme('light')}>
      <CssBaseline />
      <SnackbarProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter initialEntries={[opts.route ?? '/']}>{ui}</MemoryRouter>
        </QueryClientProvider>
      </SnackbarProvider>
    </ThemeProvider>,
    opts,
  );
}
