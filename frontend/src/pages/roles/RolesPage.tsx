import { Box, Card, CardContent, Checkbox, FormControlLabel, Stack, Typography, Chip, Divider } from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { usePermissions, useRoles, useUpdateRole, useToast } from '@/hooks';
import type { Role } from '@/api';

export function RolesPage() {
  const { data: roles = [], isLoading } = useRoles();
  const { data: perms = [] } = usePermissions();
  const updateRole = useUpdateRole();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const role = roles.find((r) => r.id === selectedId) ?? roles[0];
  if (isLoading || !role) return <LoadingState />;

  const currentPerms = new Set(role.rolePermissions.map((rp) => rp.permissionId));

  async function togglePerm(roleObj: Role, permId: number) {
    const next = new Set(roleObj.rolePermissions.map((rp) => rp.permissionId));
    if (next.has(permId)) next.delete(permId); else next.add(permId);
    try {
      await updateRole.mutateAsync({ id: roleObj.id, body: { permissionIds: [...next] } });
      toast.success('Role updated');
    } catch (e) { toast.error(e); }
  }

  // Group permissions by resource for display
  const byResource = perms.reduce<Record<string, typeof perms>>((acc, p) => {
    (acc[p.resource] ??= []).push(p);
    return acc;
  }, {});

  return (
    <Box>
      <PageHeader title="Roles & Permissions" subtitle="System roles are predefined; permissions can be adjusted." />
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="stretch">
        <Card sx={{ width: { md: 280 } }}>
          <CardContent>
            <Typography variant="h4" sx={{ mb: 1.5 }}>Roles</Typography>
            <Stack spacing={1}>
              {roles.map((r) => (
                <Box key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  sx={{ p: 1.5, borderRadius: 1, cursor: 'pointer', bgcolor: (role?.id === r.id) ? 'action.selected' : 'transparent', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Typography fontWeight={600}>{r.name} {r.isSystem && <Chip size="small" label="system" sx={{ ml: 1 }} />}</Typography>
                  <Typography variant="caption" color="text.secondary">{r.description}</Typography>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h4">{role.name}</Typography>
            <Typography variant="body2" color="text.secondary">{role.description}</Typography>
            <Divider sx={{ my: 2 }} />
            <Stack spacing={2}>
              {Object.entries(byResource).map(([resource, items]) => (
                <Box key={resource}>
                  <Typography variant="overline" color="text.secondary">{resource}</Typography>
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                    {items.map((p) => (
                      <FormControlLabel
                        key={p.id}
                        control={<Checkbox checked={currentPerms.has(p.id)} onChange={() => togglePerm(role, p.id)} />}
                        label={p.action}
                      />
                    ))}
                  </Stack>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
