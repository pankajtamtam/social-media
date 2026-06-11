import crypto from 'crypto';
import type { SocialConnector } from '../base/SocialConnector';
import type { FetchOptions, IngestedMention, PublishParams, PublishResult } from '../base/types';
import { logger } from '../../config';

/**
 * Deterministic-ish mock connector for Phase 1. Produces synthetic mentions on
 * each fetch so the inbox demonstrates ongoing activity. Replace with a real
 * platform client in Phase 2 — the rest of the system is unchanged.
 */
export class MockConnector implements SocialConnector {
  constructor(readonly platformCode: string, readonly platformName: string) {}

  async fetchMentions(options: FetchOptions = {}): Promise<IngestedMention[]> {
    const limit = Math.min(options.limit ?? 5, 10);
    const since = options.since ?? new Date(Date.now() - 60 * 60 * 1000);
    const mentions: IngestedMention[] = [];

    for (let i = 0; i < limit; i++) {
      const id = `mock-${this.platformCode}-${Date.now()}-${i}-${crypto.randomBytes(3).toString('hex')}`;
      const minutesAgo = Math.floor(Math.random() * 30);
      const postedAt = new Date(Math.max(since.getTime(), Date.now() - minutesAgo * 60_000));
      const sentiment = pickWeighted([
        ['POSITIVE', 30],
        ['NEUTRAL',  35],
        ['NEGATIVE', 30],
        ['UNKNOWN',  5],
      ]);

      mentions.push({
        externalId: id,
        content:    randomContent(this.platformName, sentiment),
        sentiment,
        sentimentScore:
          sentiment === 'POSITIVE' ? 0.5 + Math.random() * 0.5 :
          sentiment === 'NEGATIVE' ? -1 + Math.random() * 0.4   :
          sentiment === 'NEUTRAL'  ? -0.2 + Math.random() * 0.4 : undefined,
        language: 'en',
        sourceUrl: `https://${this.platformCode}.example.com/p/${id}`,
        postedAt,
        rawPayload: { mock: true, platform: this.platformCode },
        customer: {
          externalId:  `mock-user-${this.platformCode}-${Math.floor(Math.random() * 200)}`,
          handle:      `user${Math.floor(Math.random() * 9999)}`,
          displayName: pickName(),
          avatarUrl:   `https://i.pravatar.cc/150?u=${id}`,
          language:    'en',
        },
      });
    }

    logger.debug({ platform: this.platformCode, count: mentions.length }, 'mock: fetched mentions');
    return mentions;
  }

  async publishReply(params: PublishParams): Promise<PublishResult> {
    const externalPostId = `mock-reply-${this.platformCode}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    logger.info({ platform: this.platformCode, mention: params.externalMentionId, externalPostId }, 'mock: publish reply');
    return { externalPostId, postedAt: new Date() };
  }

  async healthCheck(): Promise<{ ok: boolean }> {
    return { ok: true };
  }
}

// ----- helpers -------------------------------------------------------------
type Sentiment = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | 'UNKNOWN';

function pickWeighted<T extends string>(items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [v, w] of items) {
    if ((r -= w) <= 0) return v;
  }
  return items[0]![0];
}

function pickName(): string {
  const first = ['Alex', 'Sam', 'Jordan', 'Riya', 'Aman', 'Priya', 'Jordan', 'Kim', 'Chen', 'Diego'];
  const last  = ['Patel', 'Khan', 'Singh', 'Garcia', 'Lee', 'Schmidt', 'Wong', 'Silva', 'Ali', 'Brown'];
  return `${first[Math.floor(Math.random() * first.length)]} ${last[Math.floor(Math.random() * last.length)]}`;
}

function randomContent(platform: string, sentiment: Sentiment): string {
  const negatives = [
    `My order from @brand never arrived. This is unacceptable on ${platform}.`,
    `Worst customer service experience. Two weeks and no response.`,
    `App keeps crashing after the latest update. Please fix.`,
    `Charged twice for the same order. Need a refund immediately.`,
  ];
  const positives = [
    `Just wanted to say the new feature is fantastic! Thanks @brand!`,
    `Great service from your support team yesterday — quick and helpful.`,
    `Loving the redesign of the app, much easier to navigate now.`,
  ];
  const neutrals = [
    `Question — does the warranty cover battery replacement?`,
    `Anyone else seeing slow load times in the dashboard?`,
    `Is there a way to export my data to CSV?`,
  ];
  const unknowns = [`@brand 🤔`, `Hmm.`, `…`];

  const pool =
    sentiment === 'POSITIVE' ? positives :
    sentiment === 'NEGATIVE' ? negatives :
    sentiment === 'NEUTRAL'  ? neutrals  : unknowns;

  return pool[Math.floor(Math.random() * pool.length)]!;
}
