import { apiFetch } from '@/lib/api/client';
import { CabinClass, FlightStatus } from '@/types/enums';

export interface ManagedFlightAirport {
  id: string;
  iataCode: string;
  name: string;
  cityName?: string | null;
  countryCode?: string;
  timezone: string;
}

export interface ManagedFlightCabin {
  id: string;
  cabinClass: CabinClass;
  basePrice: number;
  currency: string;
  availableSeats: number;
  totalSeats?: number;
  heldSeats?: number;
  checkedBagsIncluded: number;
  checkedBagMaxWeightKg: number;
  checkedBagsIncludedOverride?: number;
  checkedBagMaxWeightKgOverride?: number;
}

export interface ManagedFlightItem {
  id: string;
  flightNumber: string;
  airlineId?: string;
  departureAirport: ManagedFlightAirport;
  arrivalAirport: ManagedFlightAirport;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stopsCount: number;
  aircraftType?: string | null;
  baseCurrency?: string;
  status: FlightStatus;
  cancellationReason?: string | null;
  cabins: ManagedFlightCabin[];
}

export interface ManagedAirlineFlightsPage {
  data: ManagedFlightItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateCabinInput {
  cabinClass: CabinClass;
  totalSeats: number;
  basePrice: number;
  checkedBagsIncludedOverride?: number;
  checkedBagMaxWeightKgOverride?: number;
}

export interface CreateFlightInput {
  airlineId: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: string;
  arrivalTime: string;
  aircraftType?: string;
  stopsCount?: number;
  baseCurrency?: string;
  cabins?: CreateCabinInput[];
}

export interface UpdateFlightInput {
  flightNumber?: string;
  departureAirport?: string;
  arrivalAirport?: string;
  departureTime?: string;
  arrivalTime?: string;
  aircraftType?: string;
  stopsCount?: number;
}

export interface UpdateCabinInput {
  totalSeats?: number;
  basePrice?: number;
  checkedBagsIncludedOverride?: number;
  checkedBagMaxWeightKgOverride?: number;
}

export function formatManagedCabinName(cabin: CabinClass | string): string {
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

export function toLocalDateTimeInputValue(isoWithOffset: string): string {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(isoWithOffset.trim());
  return match ? match[1] : '';
}

export function formatAirportClock(isoWithOffset: string): string {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})?$/.exec(
      isoWithOffset.trim(),
    );
  if (!match) return isoWithOffset;
  const [, year, month, day, hour, minute, offset] = match;
  const offsetText = offset ? (offset === 'Z' ? 'UTC' : `UTC${offset}`) : '';
  return `${year}-${month}-${day} ${hour}:${minute}${offsetText ? ` (${offsetText})` : ''}`;
}

export const airlineFlightsApi = {
  list(
    airlineId: string,
    query?: { page?: number; limit?: number; status?: string; search?: string },
  ): Promise<ManagedAirlineFlightsPage> {
    return apiFetch<ManagedAirlineFlightsPage>(
      `/airlines/${encodeURIComponent(airlineId)}/flights`,
      { query },
    );
  },

  getFlight(flightId: string): Promise<{
    id: string;
    flightNumber: string;
    departureAirport: ManagedFlightAirport & { _id?: string };
    arrivalAirport: ManagedFlightAirport & { _id?: string };
    departureTime: string;
    arrivalTime: string;
    durationMinutes: number;
    stopsCount: number;
    aircraftType?: string | null;
    status: FlightStatus;
    cabins: ManagedFlightCabin[];
  }> {
    return apiFetch(`/flights/${encodeURIComponent(flightId)}`);
  },

  createFlight(payload: CreateFlightInput): Promise<ManagedFlightItem> {
    return apiFetch<ManagedFlightItem>('/flights', {
      method: 'POST',
      body: payload,
    });
  },

  updateFlight(flightId: string, payload: UpdateFlightInput): Promise<ManagedFlightItem> {
    return apiFetch<ManagedFlightItem>(`/flights/${encodeURIComponent(flightId)}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  cancelFlight(
    flightId: string,
    reason: string,
  ): Promise<{ id: string; status: FlightStatus; cancellationReason?: string }> {
    return apiFetch(`/flights/${encodeURIComponent(flightId)}/cancel`, {
      method: 'POST',
      body: { confirmed: true, reason },
    });
  },

  addCabin(flightId: string, payload: CreateCabinInput): Promise<ManagedFlightCabin> {
    return apiFetch<ManagedFlightCabin>(`/flights/${encodeURIComponent(flightId)}/cabins`, {
      method: 'POST',
      body: payload,
    });
  },

  updateCabin(
    flightId: string,
    cabinId: string,
    payload: UpdateCabinInput,
  ): Promise<ManagedFlightCabin> {
    return apiFetch<ManagedFlightCabin>(
      `/flights/${encodeURIComponent(flightId)}/cabins/${encodeURIComponent(cabinId)}`,
      {
        method: 'PATCH',
        body: payload,
      },
    );
  },
};
