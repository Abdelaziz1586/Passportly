import { apiFetch } from '@/lib/api/client';
import { PaginatedResponse } from '@/types/api';
import { BookingType, ProviderType, Role } from '@/types/enums';
import {
  DeactivateProviderResponse,
  DiscoveredProviderItem,
  FlightSearchProviderHit,
  HotelSearchProviderHit,
  ProviderDetailSummary,
  ReactivateProviderResponse,
} from '@/types/admin-providers';

interface RawAccountForProvider {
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

interface RawAuditLogForProvider {
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
}

interface RawBookingForProvider {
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

interface RawAirlineResponse {
  id?: string;
  _id?: string;
  name: string;
  iataCode?: string;
  icaoCode?: string;
  description?: string;
  isActive: boolean;
}

interface RawHotelResponse {
  id?: string;
  _id?: string;
  name: string;
  cityName?: string;
  countryCode?: string;
  starRating?: number;
  address?: string;
  description?: string;
  isActive?: boolean;
}

interface RawHotelSearchResponse {
  data?: Array<{
    _id?: string;
    id?: string;
    name: string;
    cityName?: string;
    countryCode?: string;
    starRating?: number;
    pricePerNight?: number;
    currency?: string;
  }>;
}

interface RawFlightLegResult {
  flightNumber: string;
  departureTime: string;
  airline?: {
    id?: string;
    _id?: string;
    name: string;
    iataCode?: string;
  };
}

interface RawFlightSearchResponse {
  outbound?: { data?: RawFlightLegResult[] };
  return?: { data?: RawFlightLegResult[] };
}

export function buildProviderDirectoryFromPayloads(params: {
  airlineAccounts?: RawAccountForProvider[];
  hotelAccounts?: RawAccountForProvider[];
  auditLogs?: RawAuditLogForProvider[];
  hotelBookings?: RawBookingForProvider[];
}): DiscoveredProviderItem[] {
  const map = new Map<string, DiscoveredProviderItem>();

  const upsert = (
    type: ProviderType,
    id: string,
    name: string,
    source: string,
    opts?: {
      subtitle?: string;
      isActive?: boolean;
      moderator?: { id: string; name: string; email: string };
    },
  ) => {
    const key = `${type}:${id}`;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        id,
        type,
        name: name || id,
        subtitle: opts?.subtitle,
        isActive: opts?.isActive,
        moderators: opts?.moderator ? [opts.moderator] : [],
        source,
      });
      return;
    }

    if (name && (existing.name === existing.id || existing.name.startsWith('Airline ') || existing.name.startsWith('Hotel '))) {
      existing.name = name;
    }
    if (opts?.subtitle && !existing.subtitle) {
      existing.subtitle = opts.subtitle;
    }
    if (opts?.isActive !== undefined && existing.isActive === undefined) {
      existing.isActive = opts.isActive;
    }
    if (opts?.moderator && !existing.moderators.some((m) => m.id === opts.moderator?.id)) {
      existing.moderators.push(opts.moderator);
    }
  };

  for (const acc of [...(params.airlineAccounts ?? []), ...(params.hotelAccounts ?? [])]) {
    if (!acc.assignment?.providerId) continue;
    upsert(
      acc.assignment.providerType,
      acc.assignment.providerId,
      acc.assignment.providerName || acc.assignment.providerId,
      'Moderator Assignment',
      {
        isActive: acc.assignment.providerIsActive,
        moderator: {
          id: acc.id,
          name: `${acc.firstName} ${acc.lastName}`.trim(),
          email: acc.email,
        },
      },
    );
  }

  for (const log of params.auditLogs ?? []) {
    if (!log.targetId) continue;
    if (log.targetType !== 'Airline' && log.targetType !== 'Hotel') continue;
    const type = log.targetType === 'Airline' ? ProviderType.AIRLINE : ProviderType.HOTEL;
    const nameFromDetails =
      typeof log.details?.providerName === 'string'
        ? log.details.providerName
        : `${log.targetType} ${log.targetId.slice(-6)}`;
    const inferredActive =
      log.action === 'PROVIDER_DEACTIVATED'
        ? false
        : log.action === 'PROVIDER_REACTIVATED' || log.action === 'HOTEL_CREATED'
          ? true
          : undefined;
    upsert(type, log.targetId, nameFromDetails, 'Audit Log', { isActive: inferredActive });
  }

  for (const booking of params.hotelBookings ?? []) {
    const hotel = booking.details?.hotel;
    const hotelId = hotel?.id || hotel?._id;
    if (!hotelId || typeof hotelId !== 'string') continue;
    upsert(
      ProviderType.HOTEL,
      hotelId,
      hotel?.name || `Hotel ${hotelId.slice(-6)}`,
      'Platform Bookings',
      { subtitle: hotel?.cityName },
    );
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export const adminProvidersApi = {
  deactivateProvider(type: ProviderType, id: string): Promise<DeactivateProviderResponse> {
    return apiFetch<DeactivateProviderResponse>(
      `/admin/providers/${encodeURIComponent(type)}/${encodeURIComponent(id.trim())}/deactivate`,
      { method: 'PATCH' },
    );
  },

  reactivateProvider(type: ProviderType, id: string): Promise<ReactivateProviderResponse> {
    return apiFetch<ReactivateProviderResponse>(
      `/admin/providers/${encodeURIComponent(type)}/${encodeURIComponent(id.trim())}/reactivate`,
      { method: 'PATCH' },
    );
  },

  async getProviderDetails(type: ProviderType, id: string): Promise<ProviderDetailSummary> {
    const trimmed = id.trim();
    if (type === ProviderType.AIRLINE) {
      const data = await apiFetch<RawAirlineResponse>(`/airlines/${encodeURIComponent(trimmed)}`, {
        method: 'GET',
      });
      return {
        id: data.id || data._id || trimmed,
        type: ProviderType.AIRLINE,
        name: data.name,
        isActive: data.isActive,
        iataCode: data.iataCode,
        icaoCode: data.icaoCode,
        description: data.description,
      };
    }

    const data = await apiFetch<RawHotelResponse>(`/hotels/${encodeURIComponent(trimmed)}`, {
      method: 'GET',
    });
    return {
      id: data.id || data._id || trimmed,
      type: ProviderType.HOTEL,
      name: data.name,
      isActive: data.isActive ?? true,
      cityName: data.cityName,
      countryCode: data.countryCode,
      starRating: data.starRating,
      address: data.address,
      description: data.description,
    };
  },

  async discoverProviders(): Promise<DiscoveredProviderItem[]> {
    const [airlineModRes, hotelModRes, auditRes, bookingsRes] = await Promise.allSettled([
      apiFetch<PaginatedResponse<RawAccountForProvider>>('/admin/accounts', {
        method: 'GET',
        query: { role: Role.AIRLINE_MODERATOR, limit: 100 },
      }),
      apiFetch<PaginatedResponse<RawAccountForProvider>>('/admin/accounts', {
        method: 'GET',
        query: { role: Role.HOTEL_MODERATOR, limit: 100 },
      }),
      apiFetch<PaginatedResponse<RawAuditLogForProvider>>('/admin/audit-logs', {
        method: 'GET',
        query: { limit: 100, sortBy: 'createdAt', sortOrder: 'desc' },
      }),
      apiFetch<PaginatedResponse<RawBookingForProvider>>('/admin/bookings', {
        method: 'GET',
        query: { bookingType: BookingType.HOTEL, limit: 50, sortBy: 'createdAt', sortOrder: 'desc' },
      }),
    ]);

    const items = buildProviderDirectoryFromPayloads({
      airlineAccounts: airlineModRes.status === 'fulfilled' ? airlineModRes.value.data : [],
      hotelAccounts: hotelModRes.status === 'fulfilled' ? hotelModRes.value.data : [],
      auditLogs: auditRes.status === 'fulfilled' ? auditRes.value.data : [],
      hotelBookings: bookingsRes.status === 'fulfilled' ? bookingsRes.value.data : [],
    });

    // Enrich discovered airlines via GET /airlines/:id (supports both active & deactivated airlines)
    const airlineItems = items.filter((item) => item.type === ProviderType.AIRLINE);
    if (airlineItems.length > 0) {
      const enrichments = await Promise.allSettled(
        airlineItems.map((item) => this.getProviderDetails(ProviderType.AIRLINE, item.id)),
      );
      enrichments.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
          const target = airlineItems[idx];
          target.name = res.value.name;
          target.isActive = res.value.isActive;
          target.subtitle = res.value.iataCode
            ? `IATA ${res.value.iataCode}${res.value.icaoCode ? ` • ICAO ${res.value.icaoCode}` : ''}`
            : target.subtitle;
        }
      });
    }

    return items;
  },

  async searchPublicHotels(params: {
    destination: string;
    checkInDate: string;
    checkOutDate: string;
    guestCount: number;
  }): Promise<HotelSearchProviderHit[]> {
    const res = await apiFetch<RawHotelSearchResponse>('/hotels/search', {
      method: 'GET',
      query: {
        destination: params.destination.trim(),
        checkInDate: params.checkInDate,
        checkOutDate: params.checkOutDate,
        guestCount: params.guestCount,
        limit: 20,
      },
    });
    return (res.data ?? [])
      .map((item) => ({
        id: item.id || item._id || '',
        name: item.name,
        cityName: item.cityName,
        countryCode: item.countryCode,
        starRating: item.starRating,
        pricePerNight: item.pricePerNight,
        currency: item.currency,
      }))
      .filter((item) => Boolean(item.id));
  },

  async searchPublicFlights(params: {
    origin: string;
    destination: string;
    departureDate: string;
  }): Promise<FlightSearchProviderHit[]> {
    const res = await apiFetch<RawFlightSearchResponse>('/flights/search', {
      method: 'GET',
      query: {
        origin: params.origin.trim().toUpperCase(),
        destination: params.destination.trim().toUpperCase(),
        departureDate: params.departureDate,
        adults: 1,
        limit: 50,
      },
    });
    const airlineMap = new Map<string, FlightSearchProviderHit>();
    for (const leg of res.outbound?.data ?? []) {
      const airlineId = leg.airline?.id || leg.airline?._id;
      if (!airlineId || airlineMap.has(airlineId)) continue;
      airlineMap.set(airlineId, {
        airlineId,
        airlineName: leg.airline?.name || airlineId,
        iataCode: leg.airline?.iataCode,
        sampleFlightNumber: leg.flightNumber,
        departureTime: leg.departureTime,
      });
    }
    return Array.from(airlineMap.values());
  },
};
