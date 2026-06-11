import { Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { ResponsiveGrid } from '@/components/common/ResponsiveGrid';
import { AgentPerfTable } from '@/components/analytics/AgentPerfTable';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { SentimentChart } from '@/components/dashboard/SentimentChart';
import { PlatformChart } from '@/components/dashboard/PlatformChart';
import {
  useAnalyticsAgentPerf, useAnalyticsMentions, useAnalyticsResolutionRate,
  useAnalyticsResponseTime, useAnalyticsSentiment, useAnalyticsSlaCompliance,
} from '@/hooks';
import { AnalyticsApi } from '@/api';
import { fmtMinutes, fmtNumber, fmtPercent } from '@/utils/format';

export function AnalyticsPage() {
  const [from, setFrom] = useState<string>('');
  const [to,   setTo]   = useState<string>('');
  const range = useMemo(() => ({ from: from || undefined, to: to || undefined }), [from, to]);

  const mentions     = useAnalyticsMentions(range);
  const sentiment    = useAnalyticsSentiment(range);
  const responseTime = useAnalyticsResponseTime(range);
  const agentPerf    = useAnalyticsAgentPerf(range);
  const resolution   = useAnalyticsResolutionRate(range);
  const sla          = useAnalyticsSlaCompliance(range);

  const loading = mentions.isLoading || sentiment.isLoading || responseTime.isLoading || agentPerf.isLoading || resolution.isLoading || sla.isLoading;

  return (
    <Box>
      <PageHeader
        title="Analytics"
        actions={
          <>
            <Button component="a" href={AnalyticsApi.exportCsvUrl('agent-performance', range)} target="_blank" rel="noreferrer">Export agents CSV</Button>
            <Button component="a" href={AnalyticsApi.exportCsvUrl('mentions',           range)} target="_blank" rel="noreferrer">Export mentions CSV</Button>
          </>
        }
      />

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField label="From" type="date" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
            <TextField label="To"   type="date" InputLabelProps={{ shrink: true }} value={to}   onChange={(e) => setTo(e.target.value)} />
          </Stack>
        </CardContent>
      </Card>

      {loading ? <LoadingState /> : (
        <>
          <ResponsiveGrid columns={{ xs: 1, sm: 2, md: 4 }} sx={{ mb: 2 }}>
            <KpiCard label="Avg first-response" value={fmtMinutes(responseTime.data?.avgMinutes ?? 0)} accent="#0ea5e9" hint={`p90 ${fmtMinutes(responseTime.data?.p90 ?? 0)}`} />
            <KpiCard label="Resolution rate"    value={fmtPercent(resolution.data?.rate ?? 0)} accent="#16a34a" hint={`${fmtNumber(resolution.data?.resolved)} / ${fmtNumber(resolution.data?.total)}`} />
            <KpiCard label="SLA compliance"     value={fmtPercent(sla.data?.compliancePercent ?? 0)} accent="#a78bfa" hint={`${fmtNumber(sla.data?.breaches)} breach(es)`} />
            <KpiCard label="Cases analysed"     value={fmtNumber(resolution.data?.total ?? 0)} accent="#64748b" />
          </ResponsiveGrid>

          <ResponsiveGrid columns={{ xs: 1, md: 2 }} sx={{ mb: 2 }}>
            <PlatformChart  data={mentions.data ?? []} />
            <SentimentChart data={sentiment.data ?? []} />
          </ResponsiveGrid>

          <Card>
            <CardContent>
              <Typography variant="h4" sx={{ mb: 2 }}>Agent performance</Typography>
              <AgentPerfTable rows={agentPerf.data ?? []} />
            </CardContent>
          </Card>
        </>
      )}
    </Box>
  );
}
