import { Box } from '@mui/material';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { ResponsiveGrid } from '@/components/common/ResponsiveGrid';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { MentionsTrendChart } from '@/components/dashboard/MentionsTrendChart';
import { SentimentChart } from '@/components/dashboard/SentimentChart';
import { PlatformChart } from '@/components/dashboard/PlatformChart';
import { ResolutionChart } from '@/components/dashboard/ResolutionChart';
import { useDashboardSummary } from '@/hooks';
import { fmtMinutes, fmtNumber, fmtPercent } from '@/utils/format';

export function DashboardPage() {
  const { data, isLoading } = useDashboardSummary();
  if (isLoading || !data) return <LoadingState />;
  const k = data.kpis;

  // Aggregate sentiment over the period for the donut
  const sentimentAgg = data.sentimentByPlatform.reduce<Record<string, number>>((acc, r) => {
    acc[r.sentiment] = (acc[r.sentiment] ?? 0) + r.count;
    return acc;
  }, {});
  const sentimentData = Object.entries(sentimentAgg).map(([sentiment, count]) => ({ sentiment: sentiment as never, count }));

  return (
    <Box>
      <PageHeader title="Dashboard" subtitle="Operational overview across all platforms and agents." />

      <ResponsiveGrid columns={{ xs: 1, sm: 2, md: 4 }} sx={{ mb: 2 }}>
        <KpiCard label="Open cases"           value={fmtNumber(k.openCases)}                  accent="#0ea5e9" />
        <KpiCard label="Mentions (7d)"        value={fmtNumber(k.totalMentionsLast7Days)}     accent="#22c55e" hint={`${fmtNumber(k.totalMentions)} all-time`} />
        <KpiCard label="Resolved (30d)"       value={fmtNumber(k.resolvedCasesLast30Days)}    accent="#16a34a" hint={`${fmtPercent(k.resolutionRatePercent)} resolution`} />
        <KpiCard label="SLA breaches (30d)"   value={fmtNumber(k.slaBreachesLast30Days)}      accent="#dc2626" />
        <KpiCard label="Negative mentions"    value={fmtNumber(k.negativeMentionsLast30Days)} accent="#f59e0b" hint="last 30 days" />
        <KpiCard label="Avg response time"    value={fmtMinutes(k.avgResponseTimeMinutes)}    accent="#a78bfa" hint="first response, 30d" />
        <KpiCard label="Resolution rate"      value={fmtPercent(k.resolutionRatePercent)}     accent="#0ea5e9" hint="cases created in last 30d" />
        <KpiCard label="Total mentions"       value={fmtNumber(k.totalMentions)}              accent="#64748b" />
      </ResponsiveGrid>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' }, gap: 2, mb: 2 }}>
        <MentionsTrendChart data={data.mentionsTrend} />
        <SentimentChart data={sentimentData} />
      </Box>

      <ResponsiveGrid columns={{ xs: 1, md: 2 }}>
        <PlatformChart data={data.mentionsByPlatform} />
        <ResolutionChart data={data.resolutionTrend} />
      </ResponsiveGrid>
    </Box>
  );
}
