import { buildAdminBookingsQueryParams } from '@/lib/api/admin-bookings';
import { serverApiFetch } from '@/lib/api/server';
import {
  ListAdminBookingsQuery,
  PaginatedAdminBookingsResponse,
} from '@/types/admin-bookings';

export const adminBookingsServerApi = {
  listPlatformBookings(
    query?: ListAdminBookingsQuery,
  ): Promise<PaginatedAdminBookingsResponse> {
    return serverApiFetch<PaginatedAdminBookingsResponse>('/admin/bookings', {
      query: buildAdminBookingsQueryParams(query),
      withAuthCookies: true,
    });
  },
};
