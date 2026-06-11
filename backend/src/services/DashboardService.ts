import { prisma } from '../config';

export const DashboardService = {
  async summary() {
    const now = new Date();
    const last7  = new Date(now.getTime() - 7  * 24 * 60 * 60 * 1000);
    const last30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalMentions, totalMentionsRecent,
      openCases, resolvedCases, slaBreaches,
      negativeMentions,
      casesByStatus, casesByPriority,
      mentionsByPlatform,
      mentionsTrend, sentimentDist, resolutionTrend,
    ] = await Promise.all([
      prisma.mention.count(),
      prisma.mention.count({ where: { postedAt: { gte: last7 } } }),

      prisma.case.count({ where: { status: { in: ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_CUSTOMER'] } } }),
      prisma.case.count({ where: { resolvedAt: { gte: last30 } } }),
      prisma.slaEvent.count({ where: { type: { in: ['FIRST_RESPONSE_BREACH', 'RESOLUTION_BREACH'] }, occurredAt: { gte: last30 } } }),

      prisma.mention.count({ where: { sentiment: 'NEGATIVE', postedAt: { gte: last30 } } }),

      prisma.case.groupBy({ by: ['status'],   _count: { _all: true } }),
      prisma.case.groupBy({ by: ['priority'], _count: { _all: true } }),

      prisma.mention.groupBy({ by: ['platformId'], _count: { _all: true }, where: { postedAt: { gte: last30 } } }),

      mentionsTrendByDay(last30),
      sentimentByPlatform(last30),
      resolutionTrendByDay(last30),
    ]);

    const responseTimes = await prisma.case.findMany({
      where: { firstResponseAt: { not: null }, createdAt: { gte: last30 } },
      select: { createdAt: true, firstResponseAt: true },
      take: 5000,
    });
    const avgResponseMinutes = responseTimes.length
      ? Math.round(responseTimes.reduce((s, r) => s + (r.firstResponseAt!.getTime() - r.createdAt.getTime()), 0) / responseTimes.length / 60_000)
      : 0;

    const totalResolved30 = await prisma.case.count({ where: { resolvedAt: { gte: last30 } } });
    const totalAny30      = await prisma.case.count({ where: { createdAt:  { gte: last30 } } });

    const platforms = await prisma.platform.findMany();
    const byPlatformId = new Map(platforms.map((p) => [p.id, p]));

    return {
      kpis: {
        totalMentions, totalMentionsLast7Days: totalMentionsRecent,
        openCases, resolvedCasesLast30Days: resolvedCases,
        slaBreachesLast30Days: slaBreaches,
        negativeMentionsLast30Days: negativeMentions,
        avgResponseTimeMinutes: avgResponseMinutes,
        resolutionRatePercent: totalAny30 ? Math.round((totalResolved30 / totalAny30) * 10000) / 100 : 0,
      },
      casesByStatus:   casesByStatus.map((r)   => ({ status:   r.status,   count: r._count._all })),
      casesByPriority: casesByPriority.map((r) => ({ priority: r.priority, count: r._count._all })),
      mentionsByPlatform: mentionsByPlatform.map((r) => ({
        platformCode: byPlatformId.get(r.platformId)?.code ?? 'unknown',
        platformName: byPlatformId.get(r.platformId)?.name ?? 'Unknown',
        count: r._count._all,
      })),
      mentionsTrend,
      sentimentByPlatform: sentimentDist,
      resolutionTrend,
    };
  },
};

async function mentionsTrendByDay(since: Date) {
  const rows = await prisma.$queryRaw<Array<{ day: Date; total: bigint }>>`
    SELECT DATE(posted_at) AS day, COUNT(*) AS total
      FROM mentions
     WHERE posted_at >= ${since}
     GROUP BY DATE(posted_at)
     ORDER BY day ASC
  `;
  return rows.map((r) => ({ date: toIsoDate(r.day), total: Number(r.total) }));
}

async function resolutionTrendByDay(since: Date) {
  const rows = await prisma.$queryRaw<Array<{ day: Date; resolved: bigint }>>`
    SELECT DATE(resolved_at) AS day, COUNT(*) AS resolved
      FROM cases
     WHERE resolved_at >= ${since}
     GROUP BY DATE(resolved_at)
     ORDER BY day ASC
  `;
  return rows.map((r) => ({ date: toIsoDate(r.day), resolved: Number(r.resolved) }));
}

async function sentimentByPlatform(since: Date) {
  const rows = await prisma.mention.groupBy({
    by: ['platformId', 'sentiment'],
    where: { postedAt: { gte: since } },
    _count: { _all: true },
  });
  const platforms = await prisma.platform.findMany();
  const byId = new Map(platforms.map((p) => [p.id, p]));
  return rows.map((r) => ({
    platformCode: byId.get(r.platformId)?.code,
    sentiment: r.sentiment,
    count: r._count._all,
  }));
}

function toIsoDate(d: Date): string {
  return new Date(d).toISOString().slice(0, 10);
}
