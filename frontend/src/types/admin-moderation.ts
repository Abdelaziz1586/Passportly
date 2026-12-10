import { PaginatedResponse, PaginationParams } from '@/types/api';
import { AccountStatus, ReportStatus, ReportTargetType, Role } from '@/types/enums';

export type ReportResolutionStatus =
  | ReportStatus.DISMISSED
  | ReportStatus.CONTENT_HIDDEN
  | ReportStatus.CONTENT_DELETED;

export type ReportSortBy = 'createdAt' | 'updatedAt' | 'status' | 'reviewedAt';
export type AuditLogSortBy = 'createdAt' | 'action' | 'targetType';
export type DirectContentSlug = 'blog_post' | 'comment' | 'itinerary' | 'review';

export interface ListReportsQuery extends PaginationParams {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  sortBy?: ReportSortBy;
}

export interface ReportUserSummary {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: Role;
  status?: AccountStatus;
}

export interface AdminReportItem {
  id: string;
  reporter: ReportUserSummary | string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details?: string;
  status: ReportStatus;
  reviewedBy?: ReportUserSummary | string | null;
  reviewedAt?: string;
  resolutionNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PaginatedReportsResponse = PaginatedResponse<AdminReportItem>;

export interface ResolveReportPayload {
  status: ReportResolutionStatus;
  resolutionNotes?: string;
}

export interface ResolveReportResponse {
  id: string;
  reporter: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: ReportStatus;
  reviewedBy: string;
  reviewedAt: string;
  resolutionNotes?: string;
}

export interface DeleteContentResponse {
  message: string;
  type: DirectContentSlug | string;
  id: string;
  ownerId: string;
  resolvedPendingReports: number;
}

export interface ListAuditLogsQuery extends PaginationParams {
  actor?: string;
  action?: string;
  targetType?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: AuditLogSortBy;
}

export interface AuditLogActorSummary {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: Role;
}

export interface AuditLogItem {
  id: string;
  actor: AuditLogActorSummary | string | null;
  actorRole?: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PaginatedAuditLogsResponse = PaginatedResponse<AuditLogItem>;
