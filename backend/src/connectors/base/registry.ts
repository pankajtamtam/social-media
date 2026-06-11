import type { SocialConnector } from './SocialConnector';
import { env, logger } from '../../config';
import { MockConnector } from '../mock/MockConnector';

const PLATFORMS = ['instagram', 'facebook', 'linkedin', 'twitter', 'google'] as const;
type PlatformCode = (typeof PLATFORMS)[number];

const registry = new Map<string, SocialConnector>();

export function initConnectors(): void {
  if (registry.size > 0) return;

  if (env.connectors.mode !== 'mock') {
    logger.warn({ mode: env.connectors.mode }, 'CONNECTOR_MODE != mock but live connectors are not implemented in Phase 1; falling back to mock');
  }

  for (const code of PLATFORMS) {
    registry.set(code, new MockConnector(code, prettyName(code)));
  }
  logger.info({ count: registry.size }, 'connectors initialised');
}

export function getConnector(code: string): SocialConnector {
  const c = registry.get(code);
  if (!c) throw new Error(`No connector registered for platform: ${code}`);
  return c;
}

export function listConnectors(): SocialConnector[] {
  return [...registry.values()];
}

function prettyName(code: PlatformCode): string {
  switch (code) {
    case 'instagram': return 'Instagram';
    case 'facebook':  return 'Facebook';
    case 'linkedin':  return 'LinkedIn';
    case 'twitter':   return 'Twitter/X';
    case 'google':    return 'Google Reviews';
  }
}
