import { apiFetch } from '@/lib/api/client';
import { CabinClass, TripType } from '@/types/enums';
import type { AirportItem } from '@/types/reference';

export interface FlightSearchCabin {
  id: string;
  cabinClass: CabinClass;
  basePrice: number;
  currency: string;
  availableSeats: number;
  checkedBagsIncluded: number;
  checkedBagMaxWeightKg: number;
}

export interface FlightSearchAirline {
  id: string;
  name: string;
  iataCode: string;
  icaoCode?: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive: boolean;
}

export interface FlightSearchResultItem {
  id: string;
  flightNumber: string;
  departureTime: string;
  departureUtc: string;
  arrivalTime: string;
  durationMinutes: number;
  stopsCount: number;
  partyFare: number;
  cabin: FlightSearchCabin;
  airline: FlightSearchAirline;
}

export interface FlightSearchLegPage {
  data: FlightSearchResultItem[];
  total: number;
  page: number;
  limit: number;
}

export interface FlightSearchResponse {
  outbound: FlightSearchLegPage;
  return?: FlightSearchLegPage;
}

export interface FlightSearchForm {
  tripType: TripType;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  adults: string;
  children: string;
  infants: string;
  cabinClass: string;
  maxStops: string;
  minPrice: string;
  maxPrice: string;
  currency: string;
  sort: 'departure' | 'price' | 'duration';
  page: string;
}

export type FlightSearchErrors = Partial<Record<keyof FlightSearchForm, string>>;
export type FlightSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function readFlightSearch(params: FlightSearchParams): FlightSearchForm {
  const rawTripType = first(params.tripType).toUpperCase();
  const returnDate = first(params.returnDate).trim();
  const tripType =
    rawTripType === TripType.ROUND_TRIP || (!rawTripType && Boolean(returnDate))
      ? TripType.ROUND_TRIP
      : TripType.ONE_WAY;

  const rawSort = first(params.sort);
  const sort: FlightSearchForm['sort'] =
    rawSort === 'price' || rawSort === 'duration' || rawSort === 'departure'
      ? rawSort
      : 'departure';

  return {
    tripType,
    origin: first(params.origin).trim().toUpperCase(),
    destination: first(params.destination).trim().toUpperCase(),
    departureDate: first(params.departureDate).trim(),
    returnDate: tripType === TripType.ROUND_TRIP ? returnDate : '',
    adults: first(params.adults).trim() || '1',
    children: first(params.children).trim() || '0',
    infants: first(params.infants).trim() || '0',
    cabinClass: first(params.cabinClass).trim().toUpperCase(),
    maxStops: first(params.maxStops).trim(),
    minPrice: first(params.minPrice).trim(),
    maxPrice: first(params.maxPrice).trim(),
    currency: first(params.currency).trim().toUpperCase(),
    sort,
    page: first(params.page).trim() || '1',
  };
}

export function validateFlightSearch(
  form: FlightSearchForm,
  today = new Date().toISOString().slice(0, 10),
): FlightSearchErrors {
  const errors: FlightSearchErrors = {};

  if (!form.origin.trim()) {
    errors.origin = 'Enter an origin airport code.';
  } else if (!/^[A-Za-z0-9]{3}$|^[a-f\d]{24}$/i.test(form.origin.trim())) {
    errors.origin = 'Select an airport or enter a 3-letter IATA code (e.g. CAI).';
  }

  if (!form.destination.trim()) {
    errors.destination = 'Enter a destination airport code.';
  } else if (!/^[A-Za-z0-9]{3}$|^[a-f\d]{24}$/i.test(form.destination.trim())) {
    errors.destination = 'Select an airport or enter a 3-letter IATA code (e.g. LHR).';
  }

  if (
    form.origin.trim() &&
    form.destination.trim() &&
    form.origin.trim().toUpperCase() === form.destination.trim().toUpperCase()
  ) {
    errors.destination = 'Destination must differ from origin.';
  }

  if (!isCalendarDate(form.departureDate) || form.departureDate < today) {
    errors.departureDate = 'Choose today or a future departure date.';
  }

  if (form.tripType === TripType.ROUND_TRIP) {
    if (!isCalendarDate(form.returnDate)) {
      errors.returnDate = 'Choose a return date.';
    } else if (
      isCalendarDate(form.departureDate) &&
      form.returnDate < form.departureDate
    ) {
      errors.returnDate = 'Return date cannot precede departure date.';
    }
  }

  const adultsNum = Number(form.adults);
  const childrenNum = Number(form.children || '0');
  const infantsNum = Number(form.infants || '0');

  if (!/^\d+$/.test(form.adults) || adultsNum < 1 || adultsNum > 9) {
    errors.adults = 'Adults must be between 1 and 9.';
  }
  if (!/^\d+$/.test(form.children || '0') || childrenNum < 0 || childrenNum > 9) {
    errors.children = 'Children must be between 0 and 9.';
  }
  if (!/^\d+$/.test(form.infants || '0') || infantsNum < 0 || infantsNum > 9) {
    errors.infants = 'Infants must be between 0 and 9.';
  } else if (!errors.adults && infantsNum > adultsNum) {
    errors.infants = 'Infants cannot outnumber adults.';
  }

  if (form.cabinClass && !Object.values(CabinClass).includes(form.cabinClass as CabinClass)) {
    errors.cabinClass = 'Select a valid cabin class.';
  }

  if (form.maxStops !== '' && (!/^\d+$/.test(form.maxStops) || Number(form.maxStops) < 0)) {
    errors.maxStops = 'Max stops must be 0 or higher.';
  }

  for (const key of ['minPrice', 'maxPrice'] as const) {
    if (form[key] && (!Number.isFinite(Number(form[key])) || Number(form[key]) < 0)) {
      errors[key] = 'Enter a non-negative price.';
    }
  }

  if (form.minPrice && form.maxPrice && Number(form.minPrice) > Number(form.maxPrice)) {
    errors.maxPrice = 'Max price must be at least min price.';
  }

  const needsCurrency =
    form.sort === 'price' || form.minPrice !== '' || form.maxPrice !== '';
  if (form.currency && !/^[A-Za-z]{3}$/.test(form.currency)) {
    errors.currency = 'Enter a 3-letter currency code (e.g. USD).';
  } else if (needsCurrency && !form.currency) {
    errors.currency = 'Select a currency when filtering or sorting by price.';
  }

  return errors;
}

export function flightSearchApiQuery(form: FlightSearchForm) {
  const needsCurrency =
    form.sort === 'price' || form.minPrice !== '' || form.maxPrice !== '';
  const effectiveCurrency = form.currency || (needsCurrency ? 'USD' : undefined);

  return {
    origin: form.origin.trim(),
    destination: form.destination.trim(),
    departureDate: form.departureDate,
    returnDate:
      form.tripType === TripType.ROUND_TRIP && form.returnDate
        ? form.returnDate
        : undefined,
    adults: Number(form.adults || '1'),
    children: Number(form.children || '0'),
    infants: Number(form.infants || '0'),
    cabinClass: form.cabinClass || undefined,
    maxStops: form.maxStops !== '' ? Number(form.maxStops) : undefined,
    minPrice: form.minPrice !== '' ? Number(form.minPrice) : undefined,
    maxPrice: form.maxPrice !== '' ? Number(form.maxPrice) : undefined,
    currency: effectiveCurrency,
    sort: form.sort,
    page: Number(form.page || '1'),
    limit: 10,
  };
}

export function flightSearchHref(form: FlightSearchForm): string {
  const params = new URLSearchParams();
  params.set('tripType', form.tripType);
  if (form.origin) params.set('origin', form.origin.trim().toUpperCase());
  if (form.destination) params.set('destination', form.destination.trim().toUpperCase());
  if (form.departureDate) params.set('departureDate', form.departureDate);
  if (form.tripType === TripType.ROUND_TRIP && form.returnDate) {
    params.set('returnDate', form.returnDate);
  }
  if (form.adults) params.set('adults', form.adults);
  if (form.children && form.children !== '0') params.set('children', form.children);
  if (form.infants && form.infants !== '0') params.set('infants', form.infants);
  if (form.cabinClass) params.set('cabinClass', form.cabinClass);
  if (form.maxStops !== '') params.set('maxStops', form.maxStops);
  if (form.minPrice !== '') params.set('minPrice', form.minPrice);
  if (form.maxPrice !== '') params.set('maxPrice', form.maxPrice);
  if (form.currency) params.set('currency', form.currency.toUpperCase());
  if (form.sort && form.sort !== 'departure') params.set('sort', form.sort);
  if (form.page && form.page !== '1') params.set('page', form.page);
  return `/flights?${params.toString()}`;
}

export function flightDetailsHref(
  flightId: string,
  cabin: CabinClass,
  form: FlightSearchForm,
  extras?: { returnFlightId?: string; returnCabin?: CabinClass },
): string {
  const params = new URLSearchParams({
    cabin,
    adults: form.adults || '1',
    children: form.children || '0',
    infants: form.infants || '0',
  });
  if (extras?.returnFlightId) {
    params.set('returnFlightId', extras.returnFlightId);
    if (extras.returnCabin) params.set('returnCabin', extras.returnCabin);
  }
  return `/flights/${encodeURIComponent(flightId)}?${params.toString()}`;
}

export function flightCheckoutHref(params: {
  flightId: string;
  cabin: CabinClass;
  adults: string;
  children: string;
  infants: string;
  returnFlightId?: string;
  returnCabin?: CabinClass;
}): string {
  const sp = new URLSearchParams({
    flightId: params.flightId,
    cabin: params.cabin,
    adults: params.adults || '1',
    children: params.children || '0',
    infants: params.infants || '0',
  });
  if (params.returnFlightId) {
    sp.set('returnFlightId', params.returnFlightId);
    if (params.returnCabin) sp.set('returnCabin', params.returnCabin);
  }
  return `/bookings/flights/new?${sp.toString()}`;
}

export interface ParsedLocalIso {
  dateLabel: string;
  timeLabel: string;
  offsetLabel: string;
  rawDate: string;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats an ISO-8601 airport local timestamp (e.g. "2026-12-15T14:30:00+02:00")
 * strictly in its embedded airport local wall-clock time without shifting to the browser's timezone.
 */
export function parseAirportLocalIso(value: string): ParsedLocalIso {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})?$/.exec(
    value.trim(),
  );
  if (!match) {
    return {
      dateLabel: value,
      timeLabel: value,
      offsetLabel: '',
      rawDate: value,
    };
  }
  const [, year, month, day, hour, minute, offset] = match;
  const monthIdx = Number(month) - 1;
  const monthText = MONTH_NAMES[monthIdx] ?? month;
  const offsetLabel = offset ? (offset === 'Z' ? 'UTC' : `UTC${offset}`) : '';
  return {
    dateLabel: `${monthText} ${Number(day)}, ${year}`,
    timeLabel: `${hour}:${minute}`,
    offsetLabel,
    rawDate: `${year}-${month}-${day}`,
  };
}

export function formatFlightDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatFlightCabin(cabin: CabinClass | string): string {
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

export function formatFlightMoney(amount: number, currency = 'USD'): string {
  if (!Number.isFinite(amount)) return '—';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

export function formatAirportSummary(airport: AirportItem | null | undefined, fallbackCode: string): string {
  if (!airport) return fallbackCode;
  const city = airport.cityName ? `${airport.cityName} · ` : '';
  return `${airport.iataCode} (${city}${airport.timezone})`;
}

export const flightsApi = {
  search(form: FlightSearchForm): Promise<FlightSearchResponse> {
    return apiFetch<FlightSearchResponse>('/flights/search', {
      query: flightSearchApiQuery(form),
    });
  },
};
