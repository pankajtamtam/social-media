import { Avatar, Box, Button, Card, CardContent, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField } from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { UserDialog, type UserFormValues } from '@/components/users/UserDialog';
import { useCreateUser, useDisableUser, useRoles, useUpdateUser, useUsers, useToast } from '@/hooks';
import { fmtDateTime } from '@/utils/format';
import type { CurrentUser } from '@/api/types';
import { useAuthStore } from '@/store';

export function UsersPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<CurrentUser | null>(null);
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useUsers({ page, pageSize, search: search || undefined });
  const { data: roles = [] } = useRoles();
  const createUser  = useCreateUser();
  const updateUser  = useUpdateUser();
  const disableUser = useDisableUser();
  const toast = useToast();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  async function submit(values: UserFormValues) {
    try {
      if (editing) {
        await updateUser.mutateAsync({ id: editing.id, body: { firstName: values.firstName, lastName: values.lastName, status: values.status } });
        toast.success('User updated');
      } else {
        await createUser.mutateAsync(values as never);
        toast.success('User created');
      }
      setOpen(false); setEditing(null);
    } catch (e) { toast.error(e); }
  }

  return (
    <Box>
      <PageHeader
        title="Users"
        actions={hasPermission('user:create') && (
          <Button variant="contained" onClick={() => { setEditing(null); setOpen(true); }}>New user</Button>
        )}
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <TextField size="small" label="Search" placeholder="email, name…"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} sx={{ minWidth: 280 }} />
        </CardContent>
      </Card>

      {isLoading ? <LoadingState /> : (
        <Paper>
          <TableContainer>
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell>User</TableCell>
                  <TableCell>Roles</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last login</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data?.data.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar src={u.avatarUrl ?? undefined} sx={{ width: 32, height: 32 }}>{u.firstName.charAt(0)}</Avatar>
                        <Box>
                          <Box sx={{ fontWeight: 600 }}>{u.firstName} {u.lastName}</Box>
                          <Box sx={{ fontSize: 12, color: 'text.secondary' }}>{u.email}</Box>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{u.roles.map((r) => <Chip key={r} size="small" label={r} sx={{ mr: 0.5 }} />)}</TableCell>
                    <TableCell>{u.status}</TableCell>
                    <TableCell>{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : '—'}</TableCell>
                    <TableCell align="right">
                      {hasPermission('user:update') && <Button size="small" onClick={() => { setEditing(u); setOpen(true); }}>Edit</Button>}
                      {hasPermission('user:delete') && u.status !== 'DISABLED' && (
                        <Button size="small" color="error" onClick={async () => {
                          if (!window.confirm(`Disable ${u.email}?`)) return;
                          try { await disableUser.mutateAsync(u.id); toast.success('User disabled'); }
                          catch (e) { toast.error(e); }
                        }}>Disable</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div" count={data?.meta.total ?? 0} page={page - 1} rowsPerPage={pageSize}
            onPageChange={(_e, p) => setPage(p + 1)}
            onRowsPerPageChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </Paper>
      )}

      <UserDialog open={open} user={editing} roles={roles} onClose={() => { setOpen(false); setEditing(null); }} onSubmit={submit} />
    </Box>
  );
}
