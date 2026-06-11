import { useSnackbar } from 'notistack';
import { useCallback } from 'react';
import { getErrorMessage } from '@/api';

export function useToast() {
  const { enqueueSnackbar } = useSnackbar();
  return {
    success: useCallback((msg: string) => enqueueSnackbar(msg, { variant: 'success' }), [enqueueSnackbar]),
    error:   useCallback((err: unknown, fallback = 'Something went wrong') =>
                          enqueueSnackbar(getErrorMessage(err, fallback), { variant: 'error' }),
                         [enqueueSnackbar]),
    info:    useCallback((msg: string) => enqueueSnackbar(msg, { variant: 'info' }), [enqueueSnackbar]),
    warn:    useCallback((msg: string) => enqueueSnackbar(msg, { variant: 'warning' }), [enqueueSnackbar]),
  };
}
