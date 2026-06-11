import type { Request, RequestHandler, Response } from 'express';
import client from 'prom-client';

// Default process + GC metrics on the global registry
client.collectDefaultMetrics({ prefix: 'orm_' });

const httpRequestDuration = new client.Histogram({
  name: 'orm_http_request_duration_seconds',
  help: 'HTTP request latency in seconds',
  labelNames: ['method', 'route', 'status'] as const,
  buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
});

const httpRequestsTotal = new client.Counter({
  name: 'orm_http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'] as const,
});

/** Record duration + count per request. */
export const httpMetrics: RequestHandler = (req, res, next) => {
  const start = process.hrtime.bigint();
  res.once('finish', () => {
    const route = (req.route?.path as string) ?? req.baseUrl + (req.path === '/' ? '' : req.path);
    const labels = { method: req.method, route: normalise(route), status: String(res.statusCode) };
    const seconds = Number(process.hrtime.bigint() - start) / 1e9;
    httpRequestDuration.observe(labels, seconds);
    httpRequestsTotal.inc(labels);
  });
  next();
};

/** GET /metrics handler — Prometheus exposition format. */
export const metricsHandler = async (_req: Request, res: Response): Promise<void> => {
  res.setHeader('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
};

function normalise(route: string): string {
  // Strip ids so cardinality stays bounded
  return route.replace(/\/\d+(?=\/|$)/g, '/:id').slice(0, 80);
}
