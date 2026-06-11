import type { Sentiment } from '@prisma/client';

export interface IngestedAttachment {
  type: 'IMAGE' | 'VIDEO' | 'LINK' | 'FILE';
  url: string;
  mimeType?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
}

export interface IngestedCustomer {
  externalId:   string;
  handle?:      string;
  displayName?: string;
  avatarUrl?:   string;
  email?:       string;
  phone?:       string;
  language?:    string;
  country?:     string;
  metadata?:    Record<string, unknown>;
}

export interface IngestedMention {
  externalId:      string;
  content:         string;
  sentiment?:      Sentiment;
  sentimentScore?: number;
  language?:       string;
  sourceUrl?:      string;
  postedAt:        Date;
  rawPayload?:     Record<string, unknown>;
  customer:        IngestedCustomer;
  attachments?:    IngestedAttachment[];
}

export interface FetchOptions {
  since?: Date;
  limit?: number;
}

export interface PublishParams {
  externalCustomerId: string;
  externalMentionId:  string;
  body:               string;
  metadata?:          Record<string, unknown>;
}

export interface PublishResult {
  externalPostId: string;
  postedAt:       Date;
  raw?:           Record<string, unknown>;
}
