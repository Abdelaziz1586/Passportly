import {
  buildAuditLogsQueryParams,
  buildReportsQueryParams,
} from '@/lib/api/admin-moderation';
import { serverApiFetch } from '@/lib/api/server';
import {
  ListAuditLogsQuery,
  ListReportsQuery,
  PaginatedAuditLogsResponse,
  PaginatedReportsResponse,
} from '@/types/admin-moderation';

export const adminModerationServerApi = {
  listReports(query?: ListReportsQuery): Promise<PaginatedReportsResponse> {
    return serverApiFetch<PaginatedReportsResponse>('/admin/reports', {
      query: buildReportsQueryParams(query),
      withAuthCookies: true,
    });
  },

  listAuditLogs(query?: ListAuditLogsQuery): Promise<PaginatedAuditLogsResponse> {
    return serverApiFetch<PaginatedAuditLogsResponse>('/admin/audit-logs', {
      query: buildAuditLogsQueryParams(query),
      withAuthCookies: true,
    });
  },
};
