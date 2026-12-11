import { API_BASE_URL, apiFetch, parseApiError } from '@/lib/api/client';
import { BookingStatus, CabinClass, FlightStatus, PassengerType } from '@/types/enums';

export interface FlightBookingCabinSummary {
  cabinClass: CabinClass;
  availableSeats: number;
}

export interface FlightBookingPassengerSeat {
  name: string;
  seat: string | null;
}

export interface FlightBookingManifestItem {
  bookingReference: string;
  status: BookingStatus;
  cabin: CabinClass;
  passengers: FlightBookingPassengerSeat[];
}

export interface FlightBookingsListResponse {
  data: FlightBookingManifestItem[];
  total: number;
  page: number;
  limit: number;
  cabins: FlightBookingCabinSummary[];
}

export interface PassengerManifestRow {
  name: string;
  type: PassengerType;
  cabin: CabinClass;
  seat: string | null;
  eTicketReference: string | null;
  extraBaggageCount: number;
  bookingReference: string;
}

export interface FlightHeaderContext {
  id: string;
  flightNumber: string;
  airline: {
    id: string;
    name: string;
    iataCode: string;
  };
  departureAirport: {
    iataCode: string;
    name: string;
    timezone: string;
  };
  arrivalAirport: {
    iataCode: string;
    name: string;
    timezone: string;
  };
  departureTime: string;
  arrivalTime: string;
  status: FlightStatus;
}

export function formatBookingCabinLabel(cabin: CabinClass | string): string {
  switch (cabin) {
    case CabinClass.ECONOMY:
      return 'Economy';
    case CabinClass.PREMIUM_ECONOMY:
      return 'Premium Economy';
    case CabinClass.BUSINESS:
      return 'Business';
    case CabinClass.FIRST:
      return 'First Class';
    default:
      return String(cabin);
  }
}

export function formatManifestTimestamp(isoWithOffset: string): string {
  const match =
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})?$/.exec(
      isoWithOffset.trim(),
    );
  if (!match) return isoWithOffset;
  const [, date, time, offset] = match;
  const offsetText = offset ? (offset === 'Z' ? 'UTC' : `UTC${offset}`) : '';
  return `${date} ${time}${offsetText ? ` (${offsetText})` : ''}`;
}

export const airlineFlightBookingsApi = {
  listBookings(
    flightId: string,
    query?: { page?: number; limit?: number; status?: BookingStatus.CONFIRMED | BookingStatus.CANCELLED },
  ): Promise<FlightBookingsListResponse> {
    return apiFetch<FlightBookingsListResponse>(
      `/flights/${encodeURIComponent(flightId)}/bookings`,
      { query },
    );
  },

  getManifestJson(flightId: string): Promise<PassengerManifestRow[]> {
    return apiFetch<PassengerManifestRow[]>(
      `/flights/${encodeURIComponent(flightId)}/passengers/export`,
      { query: { format: 'json' } },
    );
  },

  async downloadManifestCsv(flightId: string, flightNumber: string): Promise<void> {
    const url = `${API_BASE_URL}/flights/${encodeURIComponent(flightId)}/passengers/export?format=csv`;
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) {
      throw await parseApiError(response);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `passenger-manifest-${flightNumber.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  },
};
