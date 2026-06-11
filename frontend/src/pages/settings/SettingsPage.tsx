import { Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { SettingsApi } from '@/api';
import { useToast } from '@/hooks';
import { useAuthStore } from '@/store';

export function SettingsPage() {
  const { data, isLoading, refetch } = useQuery({ queryKey: ['settings'], queryFn: SettingsApi.list });
  const toast = useToast();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const canWrite = hasPermission('settings:write');

  const [draft, setDraft] = useState<Record<string, string>>({});
  useEffect(() => {
    if (data) {
      const next: Record<string, string> = {};
      for (const s of data) next[s.key] = JSON.stringify(s.value);
      setDraft(next);
    }
  }, [data]);

  async function save(key: string) {
    try {
      const value = JSON.parse(draft[key] ?? '""');
      await SettingsApi.upsert(key, value);
      toast.success(`Saved ${key}`);
      void refetch();
    } catch (e) { toast.error(e, `Invalid value for ${key}`); }
  }

  if (isLoading) return <LoadingState />;

  return (
    <Box>
      <PageHeader title="System Settings" subtitle="Only Super Admins can save changes." />
      <Stack spacing={2}>
        {data?.map((s) => (
          <Card key={s.id}>
            <CardContent>
              <Typography variant="h5">{s.key}</Typography>
              {s.description && <Typography variant="caption" color="text.secondary">{s.description}</Typography>}
              <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 2 }}>
                <TextField fullWidth size="small" multiline maxRows={3}
                  value={draft[s.key] ?? ''} onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value })}
                  disabled={!canWrite}
                />
                {canWrite && <Button onClick={() => save(s.key)}>Save</Button>}
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </Box>
  );
}
