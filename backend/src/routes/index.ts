import { Router } from 'express';
import authRoutes          from './auth.routes';
import usersRoutes         from './users.routes';
import rolesRoutes, { permissionsRouter } from './roles.routes';
import customersRoutes     from './customers.routes';
import mentionsRoutes      from './mentions.routes';
import casesRoutes         from './cases.routes';
import templatesRoutes     from './templates.routes';
import slaRoutes           from './sla.routes';
import analyticsRoutes     from './analytics.routes';
import dashboardRoutes     from './dashboard.routes';
import notificationsRoutes from './notifications.routes';
import settingsRoutes      from './settings.routes';
import auditRoutes         from './audit.routes';
import healthRoutes        from './health.routes';

export function buildRouter(): Router {
  const r = Router();
  r.use('/auth',          authRoutes);
  r.use('/users',         usersRoutes);
  r.use('/roles',         rolesRoutes);
  r.use('/permissions',   permissionsRouter);
  r.use('/customers',     customersRoutes);
  r.use('/mentions',      mentionsRoutes);
  r.use('/cases',         casesRoutes);
  r.use('/templates',     templatesRoutes);
  r.use('/sla',           slaRoutes);
  r.use('/analytics',     analyticsRoutes);
  r.use('/dashboard',     dashboardRoutes);
  r.use('/notifications', notificationsRoutes);
  r.use('/settings',      settingsRoutes);
  r.use('/',              auditRoutes);  // /audit-logs + /activity-logs
  r.use('/',              healthRoutes); // /health + /ready + /version
  return r;
}
