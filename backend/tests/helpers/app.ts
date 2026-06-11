import type { Express } from 'express';
import { createApp } from '../../src/app';

let cached: Express | null = null;

/** Lazily build the Express app once per test process. */
export function testApp(): Express {
  if (!cached) cached = createApp();
  return cached;
}
