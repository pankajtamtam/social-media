import { Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { api } from '@/api';

const schema = yup.object({ email: yup.string().email().required() });
type Values = yup.InferType<typeof schema>;

export function ForgotPasswordPage() {
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: yupResolver(schema) });

  async function onSubmit(values: Values) {
    try { await api.post('/auth/forgot-password', values); } catch { /* always succeed-on-UI to avoid email enumeration */ }
    setDone(true);
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card sx={{ width: 420, maxWidth: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h3" sx={{ mb: 2 }}>Forgot password</Typography>
          {done ? (
            <>
              <Typography color="text.secondary" sx={{ mb: 2 }}>If the email is registered, a reset link has been sent.</Typography>
              <Button component={RouterLink} to="/login">Back to sign in</Button>
            </>
          ) : (
            <Stack spacing={2} component="form" onSubmit={handleSubmit(onSubmit)}>
              <Typography variant="body2" color="text.secondary">Enter your account email and we'll send a reset link.</Typography>
              <TextField label="Email" type="email" autoFocus {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
              <Button type="submit" variant="contained" disabled={isSubmitting}>Send reset link</Button>
              <Button component={RouterLink} to="/login" size="small">Back to sign in</Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
