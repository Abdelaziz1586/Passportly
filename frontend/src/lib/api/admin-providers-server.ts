import { buildProviderDirectoryFromPayloads } from '@/lib/api/admin-providers';
import { serverApiFetch } from '@/lib/api/server';
import { PaginatedResponse } from '@/types/api';
import { BookingType, ProviderType, Role } from '@/types/enums';
import { DiscoveredProviderItem } from '@/types/admin-providers';

interface ServerAccountRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  assignment?: {
    providerType: ProviderType;
    providerId: string;
    providerName?: string;
    providerIsActive?: boolean;
  } | null;
}

interface ServerAuditLogRow {
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
}

interface ServerBookingRow {
  bookingType: BookingType;
  details?: {
    hotel?: {
      _id?: string;
      id?: string;
      name?: string;
      cityName?: string;
    };
  };
}

export const adminProvidersServerApi = {
  async discoverProviders(): Promise<DiscoveredProviderItem[] | null> {
    const [airlineModRes, hotelModRes, auditRes, bookingsRes] = await Promise.allSettled([
      serverApiFetch<PaginatedResponse<ServerAccountRow>>('/admin/accounts', {
        query: { role: Role.AIRLINE_MODERATOR, limit: 100 },
        withAuthCookies: true,
      }),
      serverApiFetch<PaginatedResponse<ServerAccountRow>>('/admin/accounts', {
        query: { role: Role.HOTEL_MODERATOR, limit: 100 },
        withAuthCookies: true,
      }),
      serverApiFetch<PaginatedResponse<ServerAuditLogRow>>('/admin/audit-logs', {
        query: { limit: 100, sortBy: 'createdAt', sortOrder: 'desc' },
        withAuthCookies: true,
      }),
      serverApiFetch<PaginatedResponse<ServerBookingRow>>('/admin/bookings', {
        query: { bookingType: BookingType.HOTEL, limit: 50, sortBy: 'createdAt', sortOrder: 'desc' },
        withAuthCookies: true,
      }),
    ]);

    if (
      airlineModRes.status === 'rejected' &&
      hotelModRes.status === 'rejected' &&
      auditRes.status === 'rejected' &&
      bookingsRes.status === 'rejected'
    ) {
      return null;
    }

    return buildProviderDirectoryFromPayloads({
      airlineAccounts: airlineModRes.status === 'fulfilled' ? airlineModRes.value.data : [],
      hotelAccounts: hotelModRes.status === 'fulfilled' ? hotelModRes.value.data : [],
      auditLogs: auditRes.status === 'fulfilled' ? auditRes.value.data : [],
      hotelBookings: bookingsRes.status === 'fulfilled' ? bookingsRes.value.data : [],
    });
  },
};
