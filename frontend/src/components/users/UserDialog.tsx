import { Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, FormGroup, MenuItem, Stack, TextField } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import type { Role } from '@/api';
import type { CurrentUser, UserStatus } from '@/api/types';

const STATUS_OPTIONS: UserStatus[] = ['ACTIVE', 'DISABLED', 'PENDING'];

const baseSchema = {
  email:     yup.string().email().required(),
  firstName: yup.string().min(1).max(100).required(),
  lastName:  yup.string().min(1).max(100).required(),
  status:    yup.string().oneOf(['ACTIVE','DISABLED','PENDING']).required(),
  roleIds:   yup.array().of(yup.number().required()).min(1, 'At least one role').required(),
};

const createSchema = yup.object({ ...baseSchema, password: yup.string().min(12).required() });
const editSchema   = yup.object({ ...baseSchema, password: yup.string().min(12).optional() });

export interface UserFormValues {
  email: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  roleIds: number[];
  password?: string;
}

interface Props {
  open: boolean;
  user?: CurrentUser | null;
  roles: Role[];
  busy?: boolean;
  onClose: () => void;
  onSubmit: (values: UserFormValues) => Promise<void> | void;
}

export function UserDialog({ open, user, roles, busy, onClose, onSubmit }: Props) {
  const editing = !!user;
  const { control, handleSubmit, register, formState: { errors } } = useForm<UserFormValues>({
    resolver: yupResolver(editing ? editSchema : createSchema) as never,
    defaultValues: user
      ? { email: user.email, firstName: user.firstName, lastName: user.lastName, status: user.status,
          roleIds: roles.filter((r) => user.roles.includes(r.name as never)).map((r) => r.id) }
      : { email: '', firstName: '', lastName: '', status: 'ACTIVE', roleIds: [], password: '' },
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editing ? 'Edit user' : 'Create user'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Email" {...register('email')} error={!!errors.email} helperText={errors.email?.message} disabled={editing} />
          <Stack direction="row" spacing={2}>
            <TextField label="First name" fullWidth {...register('firstName')} error={!!errors.firstName} helperText={errors.firstName?.message} />
            <TextField label="Last name" fullWidth {...register('lastName')}   error={!!errors.lastName}  helperText={errors.lastName?.message} />
          </Stack>
          {!editing && (
            <TextField label="Password" type="password" {...register('password')} error={!!errors.password} helperText={errors.password?.message ?? 'Min 12 chars: upper, lower, digit, symbol'} />
          )}
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <TextField select label="Status" {...field}>
                {STATUS_OPTIONS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            )}
          />
          <Controller
            name="roleIds"
            control={control}
            render={({ field }) => (
              <FormGroup>
                {roles.map((r) => (
                  <FormControlLabel
                    key={r.id}
                    control={
                      <Checkbox
                        checked={field.value.includes(r.id)}
                        onChange={(_e, checked) => field.onChange(checked
                          ? [...field.value, r.id]
                          : field.value.filter((id) => id !== r.id))}
                      />
                    }
                    label={`${r.name} — ${r.description ?? ''}`}
                  />
                ))}
                {errors.roleIds && <div style={{ color: '#dc2626', fontSize: 12 }}>{errors.roleIds.message as string}</div>}
              </FormGroup>
            )}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit(onSubmit)} variant="contained" disabled={busy}>{editing ? 'Save' : 'Create'}</Button>
      </DialogActions>
    </Dialog>
  );
}
