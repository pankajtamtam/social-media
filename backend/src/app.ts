import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env, swaggerSpec, logger } from './config';
import { buildRouter } from './routes';
import { requestId, errorHandler, notFound, generalLimiter, httpMetrics, metricsHandler } from './middlewares';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // --- Edge / security headers --------------------------------------------
  app.use(helmet({
    contentSecurityPolicy: env.isProd ? {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc:  ["'self'"],
        styleSrc:   ["'self'", "'unsafe-inline'"], // Swagger UI inline styles
        imgSrc:     ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        objectSrc:  ["'none'"],
        frameAncestors: ["'none'"],
      },
    } : false,
    crossOriginEmbedderPolicy: false,
  }));
  app.use(cors({
    origin:      env.corsOrigins,
    credentials: true,
    exposedHeaders: ['X-Request-Id'],
  }));
  app.use(compression());

  // --- Body + cookies -----------------------------------------------------
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // --- Observability ------------------------------------------------------
  app.use(requestId);
  app.use(morgan(env.log.morgan, {
    stream: { write: (msg) => logger.http(msg.trim()) },
    skip: (req) => req.path === '/api/health' || req.path === '/api/ready',
  }));

  // --- Global rate limit (per IP) ----------------------------------------
  app.use('/api', generalLimiter);

  // --- Metrics ------------------------------------------------------------
  app.use(httpMetrics);
  app.get('/metrics', metricsHandler); // expose outside /api for Prometheus scrape

  // --- Swagger UI ---------------------------------------------------------
  app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    swaggerOptions: { persistAuthorization: true },
  }));

  // --- Application routes -------------------------------------------------
  app.use('/api', buildRouter());

  // --- 404 + central error handler ---------------------------------------
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
