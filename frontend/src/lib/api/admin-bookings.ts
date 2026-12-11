import { apiFetch } from '@/lib/api/client';
import {
  AdminBookingItem,
  AdminBookingUserSummary,
  ListAdminBookingsQuery,
  PaginatedAdminBookingsResponse,
} from '@/types/admin-bookings';

export function buildAdminBookingsQueryParams(
  query?: ListAdminBookingsQuery,
): Record<string, string | number | boolean | undefined> | undefined {
  if (!query) return undefined;
  return {
    page: query.page,
    limit: query.limit,
    bookingType: query.bookingType,
    status: query.status,
    userId: query.userId?.trim() || undefined,
    fromDate: query.fromDate?.trim() || undefined,
    toDate: query.toDate?.trim() || undefined,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  };
}

export function formatBookingMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatBookingDateTime(dateStr?: string): string {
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

export function formatBookingDateOnly(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function getBookingUserDisplay(user: AdminBookingUserSummary | string): {
  id: string;
  name: string;
  email?: string;
} {
  if (typeof user === 'string') {
    return { id: user, name: `User ${user.slice(-6)}` };
  }
  const full = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
  return {
    id: user.id,
    name: full || user.email,
    email: user.email,
  };
}

export function getBookingContextSummary(item: AdminBookingItem): string {
  const details = item.details;
  if (!details) return item.bookingType === 'flight' ? 'Flight Booking' : 'Hotel Booking';

  if (item.bookingType === 'flight') {
    const legNumbers = (details.legs ?? [])
      .map((leg) =>
        typeof leg.flight === 'object' && leg.flight !== null
          ? leg.flight.flightNumber
          : undefined,
      )
      .filter((fn): fn is string => Boolean(fn));
    const counts = details.passengerCounts;
    const totalPax =
      (counts?.adults ?? 0) + (counts?.children ?? 0) + (counts?.infants ?? 0);
    const parts: string[] = [];
    if (details.tripType) parts.push(details.tripType.replace(/_/g, ' '));
    if (legNumbers.length > 0) parts.push(`Flights: ${legNumbers.join(', ')}`);
    if (totalPax > 0) parts.push(`${totalPax} passenger${totalPax === 1 ? '' : 's'}`);
    return parts.join(' • ') || 'Flight reservation';
  }

  const hotelName =
    typeof details.hotel === 'object' && details.hotel !== null
      ? details.hotel.name
      : undefined;
  const cityName =
    typeof details.hotel === 'object' && details.hotel !== null
      ? details.hotel.cityName
      : undefined;
  const parts: string[] = [];
  if (hotelName) parts.push(hotelName);
  if (cityName) parts.push(cityName);
  if (typeof details.nights === 'number') {
    parts.push(`${details.nights} night${details.nights === 1 ? '' : 's'}`);
  }
  if (typeof details.guestCount === 'number') {
    parts.push(`${details.guestCount} guest${details.guestCount === 1 ? '' : 's'}`);
  }
  return parts.join(' • ') || 'Hotel reservation';
}

export const adminBookingsApi = {
  listPlatformBookings(
    query?: ListAdminBookingsQuery,
  ): Promise<PaginatedAdminBookingsResponse> {
    return apiFetch<PaginatedAdminBookingsResponse>('/admin/bookings', {
      method: 'GET',
      query: buildAdminBookingsQueryParams(query),
    });
  },
};
