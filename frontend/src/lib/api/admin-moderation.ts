import { BadgeVariant } from '@/config/theme';
import { apiFetch } from '@/lib/api/client';
import { ReportTargetType } from '@/types/enums';
import {
  AuditLogActorSummary,
  DeleteContentResponse,
  DirectContentSlug,
  ListAuditLogsQuery,
  ListReportsQuery,
  PaginatedAuditLogsResponse,
  PaginatedReportsResponse,
  ReportUserSummary,
  ResolveReportPayload,
  ResolveReportResponse,
} from '@/types/admin-moderation';

export function buildReportsQueryParams(
  query?: ListReportsQuery,
): Record<string, string | number | boolean | undefined> | undefined {
  if (!query) return undefined;
  return {
    page: query.page,
    limit: query.limit,
    status: query.status,
    targetType: query.targetType,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };
}

export function buildAuditLogsQueryParams(
  query?: ListAuditLogsQuery,
): Record<string, string | number | boolean | undefined> | undefined {
  if (!query) return undefined;
  return {
    page: query.page,
    limit: query.limit,
    actor: query.actor?.trim() || undefined,
    action: query.action?.trim() || undefined,
    targetType: query.targetType?.trim() || undefined,
    fromDate: query.fromDate?.trim() || undefined,
    toDate: query.toDate?.trim() || undefined,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };
}

export function toContentSlug(targetType: ReportTargetType): DirectContentSlug {
  switch (targetType) {
    case ReportTargetType.BLOG_POST:
      return 'blog_post';
    case ReportTargetType.COMMENT:
      return 'comment';
    case ReportTargetType.ITINERARY:
      return 'itinerary';
    case ReportTargetType.REVIEW:
      return 'review';
  }
}

export function getTargetTypeLabel(targetType: ReportTargetType): string {
  switch (targetType) {
    case ReportTargetType.BLOG_POST:
      return 'Blog Post';
    case ReportTargetType.COMMENT:
      return 'Comment';
    case ReportTargetType.ITINERARY:
      return 'Public Itinerary';
    case ReportTargetType.REVIEW:
      return 'Hotel Review';
  }
}

export function getPublicContentHref(
  targetType: ReportTargetType,
  targetId: string,
): string | null {
  switch (targetType) {
    case ReportTargetType.BLOG_POST:
      return `/blog/${encodeURIComponent(targetId)}`;
    case ReportTargetType.ITINERARY:
      return `/itineraries/public/${encodeURIComponent(targetId)}`;
    default:
      return null;
  }
}

export function formatModerationDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatReportUserDisplay(
  userRef: ReportUserSummary | string | null | undefined,
): { id: string; name: string; email?: string } | null {
  if (!userRef) return null;
  if (typeof userRef === 'string') {
    return { id: userRef, name: `User ${userRef.slice(-6)}` };
  }
  const full = `${userRef.firstName ?? ''} ${userRef.lastName ?? ''}`.trim();
  return {
    id: userRef.id,
    name: full || userRef.email || `User ${userRef.id.slice(-6)}`,
    email: userRef.email,
  };
}

export function formatAuditActorDisplay(
  actor: AuditLogActorSummary | string | null | undefined,
): { id?: string; name: string; email?: string } {
  if (!actor) {
    return { name: 'System' };
  }
  if (typeof actor === 'string') {
    return { id: actor, name: `User ${actor.slice(-6)}` };
  }
  const full = `${actor.firstName ?? ''} ${actor.lastName ?? ''}`.trim();
  return {
    id: actor.id,
    name: full || actor.email || `User ${actor.id.slice(-6)}`,
    email: actor.email,
  };
}

export function getAuditActionVariant(action: string): BadgeVariant {
  const upper = action.toUpperCase();
  if (
    upper.includes('DELETE') ||
    upper.includes('SUSPENDED') ||
    upper.includes('DEACTIVATED')
  ) {
    return 'danger';
  }
  if (upper.includes('REACTIVATED') || upper.includes('CREATED')) {
    return 'success';
  }
  if (upper.includes('RESET') || upper.includes('RESOLVED')) {
    return 'warning';
  }
  return 'primary';
}

export const adminModerationApi = {
  listReports(query?: ListReportsQuery): Promise<PaginatedReportsResponse> {
    return apiFetch<PaginatedReportsResponse>('/admin/reports', {
      method: 'GET',
      query: buildReportsQueryParams(query),
    });
  },

  resolveReport(
    reportId: string,
    payload: ResolveReportPayload,
  ): Promise<ResolveReportResponse> {
    const trimmedNotes = payload.resolutionNotes?.trim();
    return apiFetch<ResolveReportResponse>(
      `/admin/reports/${encodeURIComponent(reportId)}`,
      {
        method: 'PATCH',
        body: {
          status: payload.status,
          ...(trimmedNotes ? { resolutionNotes: trimmedNotes } : {}),
        },
      },
    );
  },

  deleteContent(
    type: DirectContentSlug,
    contentId: string,
  ): Promise<DeleteContentResponse> {
    return apiFetch<DeleteContentResponse>(
      `/admin/content/${encodeURIComponent(type)}/${encodeURIComponent(contentId.trim())}`,
      { method: 'DELETE' },
    );
  },

  listAuditLogs(query?: ListAuditLogsQuery): Promise<PaginatedAuditLogsResponse> {
    return apiFetch<PaginatedAuditLogsResponse>('/admin/audit-logs', {
      method: 'GET',
      query: buildAuditLogsQueryParams(query),
    });
  },
};
