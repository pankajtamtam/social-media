import { Box, Button, Card, CardContent, Divider, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { useAuthStore } from '@/store';
import { UsersApi } from '@/api';
import { useToast } from '@/hooks';

const profileSchema = yup.object({
  firstName: yup.string().min(1).required(),
  lastName:  yup.string().min(1).required(),
  phone:     yup.string().max(40).optional(),
});

const passwordSchema = yup.object({
  currentPassword: yup.string().required(),
  newPassword:     yup.string().min(12).required(),
  confirmPassword: yup.string().oneOf([yup.ref('newPassword')], 'Passwords must match').required(),
});

type ProfileValues = yup.InferType<typeof profileSchema>;
type PwValues      = yup.InferType<typeof passwordSchema>;

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const changePassword = useAuthStore((s) => s.changePassword);
  const toast = useToast();

  const { register: regP, handleSubmit: subP, reset: resetP, formState: { errors: pErr, isSubmitting: pBusy } } =
    useForm<ProfileValues>({ resolver: yupResolver(profileSchema) });
  const { register: regPw, handleSubmit: subPw, reset: resetPw, formState: { errors: pwErr, isSubmitting: pwBusy } } =
    useForm<PwValues>({ resolver: yupResolver(passwordSchema) });

  useEffect(() => {
    if (user) resetP({ firstName: user.firstName, lastName: user.lastName });
  }, [user, resetP]);

  async function saveProfile(values: ProfileValues) {
    try {
      const updated = await UsersApi.updateProfile(values);
      setUser(updated);
      toast.success('Profile saved');
    } catch (e) { toast.error(e); }
  }

  async function savePassword(values: PwValues) {
    try {
      await changePassword(values.currentPassword, values.newPassword);
      toast.success('Password changed');
      resetPw();
    } catch (e) { toast.error(e); }
  }

  if (!user) return null;

  return (
    <Box>
      <PageHeader title="Profile" subtitle={user.email} />
      <Stack spacing={2}>
        <Card>
          <CardContent>
            <Typography variant="h4" sx={{ mb: 2 }}>Personal details</Typography>
            <Stack spacing={2} component="form" onSubmit={subP(saveProfile)}>
              <Stack direction="row" spacing={2}>
                <TextField label="First name" fullWidth {...regP('firstName')} error={!!pErr.firstName} helperText={pErr.firstName?.message} />
                <TextField label="Last name"  fullWidth {...regP('lastName')}  error={!!pErr.lastName}  helperText={pErr.lastName?.message} />
              </Stack>
              <TextField label="Phone" {...regP('phone')} />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button type="submit" variant="contained" disabled={pBusy}>Save</Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h4" sx={{ mb: 2 }}>Change password</Typography>
            <Stack spacing={2} component="form" onSubmit={subPw(savePassword)}>
              <TextField type="password" label="Current password" {...regPw('currentPassword')} error={!!pwErr.currentPassword} helperText={pwErr.currentPassword?.message} />
              <TextField type="password" label="New password"     {...regPw('newPassword')}     error={!!pwErr.newPassword}     helperText={pwErr.newPassword?.message ?? 'Min 12 chars: upper, lower, digit, symbol'} />
              <TextField type="password" label="Confirm password" {...regPw('confirmPassword')} error={!!pwErr.confirmPassword} helperText={pwErr.confirmPassword?.message} />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button type="submit" variant="contained" disabled={pwBusy}>Change password</Button>
              </Box>
            </Stack>
            <Divider sx={{ my: 3 }} />
            <Typography variant="caption" color="text.secondary">Last login: {user.lastLoginAt ?? 'never'}</Typography>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
