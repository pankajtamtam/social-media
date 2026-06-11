import { prisma } from '../config';
import type { Sentiment } from '@prisma/client';

export interface DateRange { from?: Date; to?: Date }

export const AnalyticsService = {
  async mentionsByPlatform(range: DateRange) {
    const rows = await prisma.mention.groupBy({
      by: ['platformId'],
      where: range.from || range.to ? { postedAt: { gte: range.from, lte: range.to } } : {},
      _count: { _all: true },
    });
    const platforms = await prisma.platform.findMany();
    const byId = new Map(platforms.map((p) => [p.id, p]));
    return rows.map((r) => ({
      platformCode: byId.get(r.platformId)?.code ?? 'unknown',
      platformName: byId.get(r.platformId)?.name ?? 'Unknown',
      count: r._count._all,
    }));
  },

  async sentimentDistribution(range: DateRange) {
    const rows = await prisma.mention.groupBy({
      by: ['sentiment'],
      where: range.from || range.to ? { postedAt: { gte: range.from, lte: range.to } } : {},
      _count: { _all: true },
    });
    return rows.map((r) => ({ sentiment: r.sentiment as Sentiment, count: r._count._all }));
  },

  async responseTimeStats(range: DateRange) {
    const where = {
      firstResponseAt: { not: null as never },
      ...(range.from || range.to ? { createdAt: { gte: range.from, lte: range.to } } : {}),
    };
    const rows = await prisma.case.findMany({
      where, select: { createdAt: true, firstResponseAt: true, priority: true },
      take: 10_000,
    });
    if (!rows.length) return { count: 0, avgMinutes: 0, p50: 0, p90: 0, p99: 0 };
    const mins = rows
      .filter((r) => r.firstResponseAt)
      .map((r) => Math.round((r.firstResponseAt!.getTime() - r.createdAt.getTime()) / 60_000))
      .sort((a, b) => a - b);
    const idx = (q: number) => Math.min(mins.length - 1, Math.floor(mins.length * q));
    const avg = Math.round(mins.reduce((s, n) => s + n, 0) / mins.length);
    return {
      count: mins.length,
      avgMinutes: avg,
      p50: mins[idx(0.5)],
      p90: mins[idx(0.9)],
      p99: mins[idx(0.99)],
    };
  },

  async agentPerformance(range: DateRange) {
    const where = range.from || range.to ? { createdAt: { gte: range.from, lte: range.to } } : {};
    const rows = await prisma.case.groupBy({
      by: ['assignedToId'],
      where: { ...where, assignedToId: { not: null } },
      _count: { _all: true },
    });
    const resolvedRows = await prisma.case.groupBy({
      by: ['assignedToId'],
      where: { ...where, assignedToId: { not: null }, resolvedAt: { not: null } },
      _count: { _all: true },
    });
    const users = await prisma.user.findMany({ where: { id: { in: rows.map((r) => r.assignedToId!).filter(Boolean) } } });
    const byId = new Map(users.map((u) => [u.id.toString(), u]));
    const resolvedById = new Map(resolvedRows.map((r) => [r.assignedToId!.toString(), r._count._all]));

    return rows.map((r) => {
      const id = r.assignedToId!.toString();
      const total = r._count._all;
      const resolved = resolvedById.get(id) ?? 0;
      const u = byId.get(id);
      return {
        userId: id,
        name:   u ? `${u.firstName} ${u.lastName}` : 'Unknown',
        email:  u?.email,
        total,
        resolved,
        resolutionRate: total > 0 ? Math.round((resolved / total) * 10000) / 100 : 0,
      };
    });
  },

  async resolutionRate(range: DateRange) {
    const where = range.from || range.to ? { createdAt: { gte: range.from, lte: range.to } } : {};
    const [total, resolved] = await Promise.all([
      prisma.case.count({ where }),
      prisma.case.count({ where: { ...where, resolvedAt: { not: null } } }),
    ]);
    return { total, resolved, rate: total ? Math.round((resolved / total) * 10000) / 100 : 0 };
  },

  async slaCompliance(range: DateRange) {
    const where = range.from || range.to ? { createdAt: { gte: range.from, lte: range.to } } : {};
    const total = await prisma.case.count({ where: { ...where, slaFirstResponseDueAt: { not: null } } });
    const breaches = await prisma.slaEvent.count({
      where: { type: { in: ['FIRST_RESPONSE_BREACH', 'RESOLUTION_BREACH'] }, ...(range.from || range.to ? { occurredAt: { gte: range.from, lte: range.to } } : {}) },
    });
    return { total, breaches, compliancePercent: total ? Math.round(((total - breaches) / total) * 10000) / 100 : 100 };
  },
};
