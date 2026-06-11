import type { Request, Response } from 'express';
import { AnalyticsService } from '../services';
import { asyncHandler } from '../utils/async-handler';
import { clampDateRange } from '../utils/dates';

function range(req: Request) {
  const q = req.query as Record<string, string>;
  return clampDateRange(q.from, q.to);
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]!);
  const escape = (v: unknown) => {
    if (v === null || v === undefined) return '';
    const s = typeof v === 'string' ? v : JSON.stringify(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}

export const AnalyticsController = {
  mentions:        asyncHandler(async (req, res) => res.json(await AnalyticsService.mentionsByPlatform(range(req)))),
  sentiment:       asyncHandler(async (req, res) => res.json(await AnalyticsService.sentimentDistribution(range(req)))),
  responseTime:    asyncHandler(async (req, res) => res.json(await AnalyticsService.responseTimeStats(range(req)))),
  agentPerf:       asyncHandler(async (req, res) => res.json(await AnalyticsService.agentPerformance(range(req)))),
  resolutionRate:  asyncHandler(async (req, res) => res.json(await AnalyticsService.resolutionRate(range(req)))),
  slaCompliance:   asyncHandler(async (req, res) => res.json(await AnalyticsService.slaCompliance(range(req)))),

  exportCsv: asyncHandler(async (req: Request, res: Response) => {
    const report = (req.query.report as string) ?? 'agent-performance';
    const r = range(req);
    let rows: Record<string, unknown>[] = [];
    if (report === 'agent-performance') rows = await AnalyticsService.agentPerformance(r);
    if (report === 'mentions')          rows = await AnalyticsService.mentionsByPlatform(r);
    if (report === 'sentiment')         rows = (await AnalyticsService.sentimentDistribution(r)) as never;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${report}.csv"`);
    res.send(toCsv(rows));
  }),

  exportXlsx: asyncHandler(async (req: Request, res: Response) => {
    const ExcelJS = await import('exceljs');
    const report = (req.query.report as string) ?? 'agent-performance';
    const r = range(req);
    let rows: Record<string, unknown>[] = [];
    if (report === 'agent-performance') rows = await AnalyticsService.agentPerformance(r);
    if (report === 'mentions')          rows = await AnalyticsService.mentionsByPlatform(r);
    if (report === 'sentiment')         rows = (await AnalyticsService.sentimentDistribution(r)) as never;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'ORM Platform';
    wb.created = new Date();
    const ws = wb.addWorksheet(report);

    if (rows.length > 0) {
      ws.columns = Object.keys(rows[0]!).map((k) => ({ header: k, key: k, width: Math.max(12, k.length + 2) }));
      ws.getRow(1).font = { bold: true };
      ws.addRows(rows);
    } else {
      ws.addRow(['No data for the selected range.']);
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${report}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  }),
};
