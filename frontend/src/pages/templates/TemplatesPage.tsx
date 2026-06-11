import { Box, Button, Card, CardContent, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { useCreateTemplate, useDeleteTemplate, useTemplates, useUpdateTemplate, useToast } from '@/hooks';
import type { ReplyTemplate } from '@/api/types';
import { useAuthStore } from '@/store';

export function TemplatesPage() {
  const { data: templates = [], isLoading } = useTemplates(true);
  const create = useCreateTemplate();
  const update = useUpdateTemplate();
  const remove = useDeleteTemplate();
  const toast = useToast();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [editing, setEditing] = useState<ReplyTemplate | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [body, setBody] = useState('');

  function startEdit(t: ReplyTemplate | null) {
    setEditing(t);
    setName(t?.name ?? '');
    setCategory(t?.category ?? '');
    setBody(t?.body ?? '');
    setOpen(true);
  }

  async function save() {
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, body: { name, category, body } });
        toast.success('Template updated');
      } else {
        await create.mutateAsync({ name, category, body });
        toast.success('Template created');
      }
      setOpen(false);
    } catch (e) { toast.error(e); }
  }

  if (isLoading) return <LoadingState />;

  return (
    <Box>
      <PageHeader
        title="Reply Templates"
        actions={hasPermission('template:manage') && <Button variant="contained" onClick={() => startEdit(null)}>New template</Button>}
      />

      <Stack spacing={2}>
        {templates.map((t) => (
          <Card key={t.id}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
                <Box>
                  <Typography variant="h5">{t.name}</Typography>
                  {t.category && <Chip size="small" label={t.category} sx={{ mt: 0.5 }} />}
                  {!t.isActive && <Chip size="small" color="default" label="inactive" sx={{ mt: 0.5, ml: 1 }} />}
                </Box>
                {hasPermission('template:manage') && (
                  <Stack direction="row" spacing={1}>
                    <Button size="small" onClick={() => startEdit(t)}>Edit</Button>
                    {t.isActive && (
                      <Button size="small" color="error" onClick={async () => {
                        if (!window.confirm(`Disable "${t.name}"?`)) return;
                        try { await remove.mutateAsync(t.id); toast.success('Disabled'); }
                        catch (e) { toast.error(e); }
                      }}>Disable</Button>
                    )}
                  </Stack>
                )}
              </Stack>
              <Typography sx={{ whiteSpace: 'pre-wrap', mt: 1 }} color="text.secondary">{t.body}</Typography>
            </CardContent>
          </Card>
        ))}
      </Stack>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editing ? 'Edit template' : 'New template'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <TextField label="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
            <TextField multiline minRows={6} label="Body" value={body} onChange={(e) => setBody(e.target.value)}
              helperText='Use {{customer_name}} or {{amount}} placeholders.' />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save}>{editing ? 'Save' : 'Create'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
