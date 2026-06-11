import type { FetchOptions, IngestedMention, PublishParams, PublishResult } from './types';

/**
 * Pluggable interface for every social platform integration.
 * Phase 1 ships Mock implementations. Phase 2 swaps in real API clients
 * without touching the inbox / services / workers.
 */
export interface SocialConnector {
  /** Stable platform code: matches `platforms.code` in the DB. */
  readonly platformCode: string;

  /** Human-readable platform name. */
  readonly platformName: string;

  /** Pull new mentions since `options.since` (or recent history if absent). */
  fetchMentions(options?: FetchOptions): Promise<IngestedMention[]>;

  /** Publish an outbound reply. Implementations must be idempotent on retry. */
  publishReply(params: PublishParams): Promise<PublishResult>;

  /** Optional connectivity check, surfaced by /api/ready when CONNECTOR_MODE=live. */
  healthCheck?(): Promise<{ ok: boolean; details?: string }>;
}
