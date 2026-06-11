import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { useState } from 'react';
import { useAuthStore } from '@/store';
import { getErrorMessage } from '@/api';

const schema = yup.object({
  email: yup.string().email().required(),
  password: yup.string().required(),
});
type Values = yup.InferType<typeof schema>;

export function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from ?? '/';
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: yupResolver(schema) });

  async function onSubmit(values: Values) {
    setErr(null);
    try {
      await login(values.email, values.password);
      nav(from, { replace: true });
    } catch (e) {
      setErr(getErrorMessage(e, 'Login failed'));
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card sx={{ width: 420, maxWidth: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={1} sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: 'primary.main' }} />
              <Typography variant="h3" fontWeight={700}>ORM Platform</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">Sign in to your account</Typography>
          </Stack>

          {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

          <Stack spacing={2} component="form" onSubmit={handleSubmit(onSubmit)}>
            <TextField label="Email" type="email" autoComplete="email" autoFocus
              {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
            <TextField label="Password" type="password" autoComplete="current-password"
              {...register('password')} error={!!errors.password} helperText={errors.password?.message} />
            <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
            <Button component={RouterLink} to="/forgot-password" size="small">Forgot password?</Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
