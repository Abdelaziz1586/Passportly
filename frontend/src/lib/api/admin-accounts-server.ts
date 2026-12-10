import { buildAccountsQueryParams } from '@/lib/api/admin-accounts';
import { serverApiFetch } from '@/lib/api/server';
import { PaginatedResponse } from '@/types/api';
import { AccountStatus, ReportStatus, Role } from '@/types/enums';
import {
  AdminBookingCountResponse,
  AdminDashboardSummary,
  DashboardAuditSummary,
  DashboardReportSummary,
  ListAccountsQuery,
  PaginatedAccountsResponse,
} from '@/types/admin-accounts';

export const adminAccountsServerApi = {
  listAccounts(query?: ListAccountsQuery): Promise<PaginatedAccountsResponse> {
    return serverApiFetch<PaginatedAccountsResponse>('/admin/accounts', {
      query: buildAccountsQueryParams(query),
      withAuthCookies: true,
    });
  },

  async getDashboardSummary(): Promise<AdminDashboardSummary | null> {
    const [accountsRes, suspendedRes, airlineModRes, hotelModRes, reportsRes, bookingsRes, logsRes] =
      await Promise.allSettled([
        this.listAccounts({ page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        this.listAccounts({ page: 1, limit: 1, status: AccountStatus.SUSPENDED }),
        this.listAccounts({ page: 1, limit: 1, role: Role.AIRLINE_MODERATOR }),
        this.listAccounts({ page: 1, limit: 1, role: Role.HOTEL_MODERATOR }),
        serverApiFetch<PaginatedResponse<DashboardReportSummary>>('/admin/reports', {
          query: { page: 1, limit: 5, status: ReportStatus.PENDING },
          withAuthCookies: true,
        }),
        serverApiFetch<AdminBookingCountResponse>('/admin/bookings', {
          query: { page: 1, limit: 1 },
          withAuthCookies: true,
        }),
        serverApiFetch<PaginatedResponse<DashboardAuditSummary>>('/admin/audit-logs', {
          query: { page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' },
          withAuthCookies: true,
        }),
      ]);

    if (
      accountsRes.status === 'rejected' &&
      reportsRes.status === 'rejected' &&
      bookingsRes.status === 'rejected' &&
      logsRes.status === 'rejected'
    ) {
      return null;
    }

    return {
      totalAccounts: accountsRes.status === 'fulfilled' ? accountsRes.value.total : 0,
      suspendedAccounts: suspendedRes.status === 'fulfilled' ? suspendedRes.value.total : 0,
      moderatorsTotal:
        (airlineModRes.status === 'fulfilled' ? airlineModRes.value.total : 0) +
        (hotelModRes.status === 'fulfilled' ? hotelModRes.value.total : 0),
      pendingReportsTotal: reportsRes.status === 'fulfilled' ? reportsRes.value.total : 0,
      totalBookings: bookingsRes.status === 'fulfilled' ? bookingsRes.value.total : 0,
      totalAuditLogs: logsRes.status === 'fulfilled' ? logsRes.value.total : 0,
      recentAccounts: accountsRes.status === 'fulfilled' ? accountsRes.value.data : [],
      recentPendingReports: reportsRes.status === 'fulfilled' ? reportsRes.value.data : [],
      recentAuditLogs: logsRes.status === 'fulfilled' ? logsRes.value.data : [],
    };
  },
};
