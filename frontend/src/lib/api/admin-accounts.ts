import { apiFetch } from '@/lib/api/client';
import { PaginatedResponse } from '@/types/api';
import { AccountStatus, ProviderType, ReportStatus, Role } from '@/types/enums';
import {
  AdminBookingCountResponse,
  AdminDashboardSummary,
  AdminResetPasswordResponse,
  CreateModeratorPayload,
  CreateModeratorResponse,
  DashboardAuditSummary,
  DashboardReportSummary,
  KnownProviderOption,
  ListAccountsQuery,
  PaginatedAccountsResponse,
  ReactivateAccountResponse,
  SuspendAccountResponse,
} from '@/types/admin-accounts';

export function buildAccountsQueryParams(
  query?: ListAccountsQuery,
): Record<string, string | number | boolean | undefined> | undefined {
  if (!query) return undefined;
  return {
    page: query.page,
    limit: query.limit,
    role: query.role,
    status: query.status,
    search: query.search?.trim() || undefined,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };
}

interface RawProviderSummary {
  id?: string;
  _id?: string;
  name?: string;
  iataCode?: string;
  cityName?: string;
  isActive?: boolean;
}

interface RawAuditLogRecord {
  id: string;
  action: string;
  targetType: string;
  targetId?: string;
  actorRole?: string;
  details?: Record<string, unknown>;
  createdAt?: string;
}

export function formatAdminDateTime(dateStr?: string): string {
  if (!dateStr) return 'Never';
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

export function generateStrongTemporaryPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const special = '!@#$%^&*_-+=';
  const all = `${upper}${lower}${digits}${special}`;

  const pick = (pool: string): string => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return pool[arr[0] % pool.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(special)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export const adminAccountsApi = {
  listAccounts(query?: ListAccountsQuery): Promise<PaginatedAccountsResponse> {
    return apiFetch<PaginatedAccountsResponse>('/admin/accounts', {
      method: 'GET',
      query: buildAccountsQueryParams(query),
    });
  },

  createModerator(payload: CreateModeratorPayload): Promise<CreateModeratorResponse> {
    const trimmedPhone = payload.phone?.trim();
    return apiFetch<CreateModeratorResponse>('/admin/moderators', {
      method: 'POST',
      body: {
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        role: payload.role,
        providerId: payload.providerId.trim(),
        mustChangePassword: Boolean(payload.mustChangePassword),
      },
    });
  },

  suspendAccount(accountId: string, reason?: string): Promise<SuspendAccountResponse> {
    const trimmedReason = reason?.trim();
    return apiFetch<SuspendAccountResponse>(
      `/admin/accounts/${encodeURIComponent(accountId)}/suspend`,
      {
        method: 'PATCH',
        body: trimmedReason ? { reason: trimmedReason } : {},
      },
    );
  },

  reactivateAccount(accountId: string): Promise<ReactivateAccountResponse> {
    return apiFetch<ReactivateAccountResponse>(
      `/admin/accounts/${encodeURIComponent(accountId)}/reactivate`,
      {
        method: 'PATCH',
      },
    );
  },

  resetUserPassword(
    userId: string,
    temporaryPassword: string,
  ): Promise<AdminResetPasswordResponse> {
    return apiFetch<AdminResetPasswordResponse>(
      `/admin/users/${encodeURIComponent(userId)}/reset-password`,
      {
        method: 'POST',
        body: { temporaryPassword },
      },
    );
  },

  async lookupProvider(
    providerType: ProviderType,
    providerId: string,
  ): Promise<{ id: string; name: string; subtitle?: string; isActive?: boolean }> {
    const endpoint =
      providerType === ProviderType.AIRLINE
        ? `/airlines/${encodeURIComponent(providerId.trim())}`
        : `/hotels/${encodeURIComponent(providerId.trim())}`;
    const raw = await apiFetch<RawProviderSummary>(endpoint, { method: 'GET' });
    return {
      id: raw.id || raw._id || providerId.trim(),
      name: raw.name || 'Unnamed Provider',
      subtitle: raw.iataCode ? `IATA: ${raw.iataCode}` : raw.cityName,
      isActive: raw.isActive,
    };
  },

  async discoverKnownProviders(): Promise<KnownProviderOption[]> {
    const map = new Map<string, KnownProviderOption>();

    const [airlineModsRes, hotelModsRes, logsRes] = await Promise.allSettled([
      this.listAccounts({ role: Role.AIRLINE_MODERATOR, limit: 100 }),
      this.listAccounts({ role: Role.HOTEL_MODERATOR, limit: 100 }),
      apiFetch<PaginatedResponse<RawAuditLogRecord>>('/admin/audit-logs', {
        method: 'GET',
        query: { limit: 100, sortBy: 'createdAt', sortOrder: 'desc' },
      }),
    ]);

    const ingestAccounts = (res: PromiseSettledResult<PaginatedAccountsResponse>) => {
      if (res.status !== 'fulfilled') return;
      for (const acc of res.value.data) {
        if (!acc.assignment?.providerId) continue;
        const key = `${acc.assignment.providerType}:${acc.assignment.providerId}`;
        if (!map.has(key)) {
          map.set(key, {
            providerId: acc.assignment.providerId,
            providerType: acc.assignment.providerType,
            providerName: acc.assignment.providerName || acc.assignment.providerId,
            isActive: acc.assignment.providerIsActive,
          });
        }
      }
    };

    ingestAccounts(airlineModsRes);
    ingestAccounts(hotelModsRes);

    if (logsRes.status === 'fulfilled') {
      for (const log of logsRes.value.data) {
        if (log.targetType === 'Airline' && log.targetId) {
          const key = `${ProviderType.AIRLINE}:${log.targetId}`;
          if (!map.has(key)) {
            const name =
              typeof log.details?.providerName === 'string'
                ? log.details.providerName
                : `Airline ${log.targetId.slice(-6)}`;
            map.set(key, {
              providerId: log.targetId,
              providerType: ProviderType.AIRLINE,
              providerName: name,
              isActive:
                log.action === 'PROVIDER_DEACTIVATED'
                  ? false
                  : log.action === 'PROVIDER_REACTIVATED'
                    ? true
                    : undefined,
            });
          }
        } else if (log.targetType === 'Hotel' && log.targetId) {
          const key = `${ProviderType.HOTEL}:${log.targetId}`;
          if (!map.has(key)) {
            const name =
              typeof log.details?.providerName === 'string'
                ? log.details.providerName
                : `Hotel ${log.targetId.slice(-6)}`;
            map.set(key, {
              providerId: log.targetId,
              providerType: ProviderType.HOTEL,
              providerName: name,
              isActive:
                log.action === 'PROVIDER_DEACTIVATED'
                  ? false
                  : log.action === 'PROVIDER_REACTIVATED'
                    ? true
                    : undefined,
            });
          }
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => a.providerName.localeCompare(b.providerName));
  },

  async getDashboardSummary(): Promise<AdminDashboardSummary> {
    const [accountsRes, suspendedRes, airlineModRes, hotelModRes, reportsRes, bookingsRes, logsRes] =
      await Promise.allSettled([
        this.listAccounts({ page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        this.listAccounts({ page: 1, limit: 1, status: AccountStatus.SUSPENDED }),
        this.listAccounts({ page: 1, limit: 1, role: Role.AIRLINE_MODERATOR }),
        this.listAccounts({ page: 1, limit: 1, role: Role.HOTEL_MODERATOR }),
        apiFetch<PaginatedResponse<DashboardReportSummary>>('/admin/reports', {
          method: 'GET',
          query: { page: 1, limit: 5, status: ReportStatus.PENDING },
        }),
        apiFetch<AdminBookingCountResponse>('/admin/bookings', {
          method: 'GET',
          query: { page: 1, limit: 1 },
        }),
        apiFetch<PaginatedResponse<DashboardAuditSummary>>('/admin/audit-logs', {
          method: 'GET',
          query: { page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' },
        }),
      ]);

    const errors: string[] = [];
    if (accountsRes.status === 'rejected') errors.push('accounts');
    if (reportsRes.status === 'rejected') errors.push('reports');
    if (bookingsRes.status === 'rejected') errors.push('bookings');
    if (logsRes.status === 'rejected') errors.push('audit logs');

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
      partialError:
        errors.length > 0 ? `Could not refresh ${errors.join(', ')} metrics.` : undefined,
    };
  },
};
