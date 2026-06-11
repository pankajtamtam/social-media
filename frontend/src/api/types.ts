// Shared API DTOs. These mirror the backend response shapes used by the SPA.

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
    requestId?: string;
  };
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paged<T> {
  data: T[];
  meta: PageMeta;
}

export type UserStatus = 'ACTIVE' | 'DISABLED' | 'LOCKED' | 'PENDING';
export type RoleName   = 'SUPER_ADMIN' | 'ADMIN' | 'SUPERVISOR' | 'AGENT' | 'READ_ONLY';

export type CaseStatus   = 'NEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
export type CasePriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type Sentiment    = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | 'UNKNOWN';
export type ReplyStatus  = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'PUBLISHED' | 'FAILED';
export type PlatformCode = 'instagram' | 'facebook' | 'linkedin' | 'twitter' | 'google';

export interface CurrentUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  roles: RoleName[];
  permissions: string[];
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Platform {
  id: number;
  code: PlatformCode;
  name: string;
  isEnabled: boolean;
  color: string | null;
}

export interface Customer {
  id: string;
  platformId: number;
  handle: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  email: string | null;
  phone: string | null;
}

export interface Mention {
  id: string;
  platformId: number;
  customerId: string;
  content: string;
  sentiment: Sentiment;
  sentimentScore: string | null;
  postedAt: string;
  sourceUrl: string | null;
  customer?: Customer;
  platform?: Platform;
  attachments?: Array<{ id: string; type: 'IMAGE'|'VIDEO'|'LINK'|'FILE'; url: string; mimeType?: string }>;
  case?: { id: string; caseNumber: string; status: CaseStatus } | null;
}

export interface Case {
  id: string;
  caseNumber: string;
  mentionId: string;
  platformId: number;
  customerId: string;
  status: CaseStatus;
  priority: CasePriority;
  assignedToId: string | null;
  slaFirstResponseDueAt: string | null;
  slaResolutionDueAt: string | null;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  platform?: Platform;
  customer?: Customer;
  assignedTo?: { id: string; email: string; firstName: string; lastName: string } | null;
  mention?: Pick<Mention, 'id' | 'content' | 'sentiment' | 'postedAt'> & { attachments?: Mention['attachments'] };
}

export interface CaseNote {
  id: string;
  caseId: string;
  authorId: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
  author?: { id: string; firstName: string; lastName: string; email: string };
}

export interface CaseReply {
  id: string;
  caseId: string;
  authorId: string;
  approverId: string | null;
  templateId: number | null;
  body: string;
  status: ReplyStatus;
  externalPostId: string | null;
  rejectionReason: string | null;
  publishedAt: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  author?: { id: string; firstName: string; lastName: string; email: string };
  approver?: { id: string; firstName: string; lastName: string; email: string } | null;
}

export interface ReplyTemplate {
  id: number;
  name: string;
  category: string | null;
  body: string;
  variables: Array<{ name: string; label: string; example?: string }> | null;
  isActive: boolean;
}

export interface SlaPolicy {
  id: number;
  name: string;
  platformId: number | null;
  priority: CasePriority;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  isActive: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  kpis: {
    totalMentions: number;
    totalMentionsLast7Days: number;
    openCases: number;
    resolvedCasesLast30Days: number;
    slaBreachesLast30Days: number;
    negativeMentionsLast30Days: number;
    avgResponseTimeMinutes: number;
    resolutionRatePercent: number;
  };
  casesByStatus:   Array<{ status: CaseStatus; count: number }>;
  casesByPriority: Array<{ priority: CasePriority; count: number }>;
  mentionsByPlatform: Array<{ platformCode: string; platformName: string; count: number }>;
  mentionsTrend:      Array<{ date: string; total: number }>;
  sentimentByPlatform: Array<{ platformCode?: string; sentiment: Sentiment; count: number }>;
  resolutionTrend:    Array<{ date: string; resolved: number }>;
}
