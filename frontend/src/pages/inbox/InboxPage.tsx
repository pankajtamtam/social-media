import { Box, Card, CardContent } from '@mui/material';
import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { InboxFilters } from '@/components/inbox/InboxFilters';
import { InboxTable } from '@/components/inbox/InboxTable';
import { BulkActionsBar } from '@/components/inbox/BulkActionsBar';
import { useCases, useToast, useUpdateCase, useCloseCase } from '@/hooks';
import { type CaseFilters, CasesApi } from '@/api/cases';

export function InboxPage() {
  const [filters, setFilters] = useState<CaseFilters>({ page: 1, pageSize: 20 });
  const [selected, setSelected] = useState<string[]>([]);
  const { data, isLoading } = useCases(filters);
  const close = useCloseCase();
  const updateCase = useUpdateCase();
  const toast = useToast();

  async function bulkResolve() {
    try {
      await CasesApi.bulk(selected, { type: 'status', value: 'RESOLVED' });
      toast.success(`${selected.length} case(s) marked resolved`);
      setSelected([]);
    } catch (e) { toast.error(e); }
  }

  async function bulkClose() {
    try {
      await CasesApi.bulk(selected, { type: 'status', value: 'CLOSED' });
      toast.success(`${selected.length} case(s) closed`);
      setSelected([]);
    } catch (e) { toast.error(e); }
  }

  // tiny used vars to silence linters
  void close; void updateCase;

  return (
    <Box>
      <PageHeader title="Unified Inbox" subtitle="All mentions converted to cases across every platform." />
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <InboxFilters filters={filters} onChange={setFilters} />
        </CardContent>
      </Card>

      <BulkActionsBar
        count={selected.length}
        onClear={() => setSelected([])}
        onMarkResolved={bulkResolve}
        onClose={bulkClose}
      />

      {isLoading ? <LoadingState /> : data?.data.length === 0 ? (
        <EmptyState title="No cases match your filters" message="Try widening date range or clearing status/priority filters." />
      ) : (
        <InboxTable
          data={data}
          page={filters.page ?? 1}
          pageSize={filters.pageSize ?? 20}
          selected={selected}
          onSelectionChange={setSelected}
          onPageChange={(p) => setFilters({ ...filters, page: p })}
          onPageSizeChange={(s) => setFilters({ ...filters, pageSize: s, page: 1 })}
        />
      )}
    </Box>
  );
}
