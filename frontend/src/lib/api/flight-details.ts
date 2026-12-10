import { CabinClass, FlightStatus } from '@/types/enums';

export interface DetailAirport {
  _id?: string;
  id?: string;
  iataCode: string;
  icaoCode?: string;
  name: string;
  cityName?: string | null;
  countryCode?: string;
  timezone: string;
}

export interface DetailBaggagePolicy {
  carryOnBagsIncluded?: number;
  carryOnMaxWeightKg?: number;
  carryOnMaxDimensions?: string;
  checkedBagsIncluded?: number;
  checkedBagMaxWeightKg?: number;
  extraBagFee?: number;
  maxExtraBagsPerPassenger?: number;
  overweightFeePerKg?: number;
  currency?: string;
  notes?: string;
}

export interface DetailCancellationTier {
  daysBeforeDeparture: number;
  refundPercentage: number;
}

export interface DetailAirline {
  id: string;
  name: string;
  iataCode: string;
  icaoCode?: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive: boolean;
  baggagePolicy?: DetailBaggagePolicy;
  cancellationPolicy?: {
    tiers: DetailCancellationTier[] | null;
  };
}

export interface DetailCabin {
  id: string;
  cabinClass: CabinClass;
  basePrice: number;
  currency: string;
  availableSeats: number;
  checkedBagsIncluded: number;
  checkedBagMaxWeightKg: number;
}

export interface FlightDetailsResponse {
  id: string;
  flightNumber: string;
  airline: DetailAirline;
  departureAirport: DetailAirport;
  arrivalAirport: DetailAirport;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stopsCount: number;
  aircraftType?: string | null;
  status: FlightStatus;
  cabins: DetailCabin[];
}

export interface FlightDetailContextParams {
  cabin?: string;
  adults: number;
  children: number;
  infants: number;
  returnFlightId?: string;
  returnCabin?: string;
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

export function formatLocalAirportTimestamp(isoWithOffset: string): {
  dateLabel: string;
  timeLabel: string;
  offsetLabel: string;
} {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})?$/.exec(
      isoWithOffset.trim(),
    );
  if (!match) {
    return { dateLabel: isoWithOffset, timeLabel: isoWithOffset, offsetLabel: '' };
  }
  const [, year, month, day, hour, minute, offset] = match;
  const monthText = MONTH_NAMES[Number(month) - 1] ?? month;
  const offsetLabel = offset ? (offset === 'Z' ? 'UTC' : `UTC${offset}`) : '';
  return {
    dateLabel: `${monthText} ${Number(day)}, ${year}`,
    timeLabel: `${hour}:${minute}`,
    offsetLabel,
  };
}

export function formatCabinName(cabin: CabinClass | string): string {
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

export function formatDurationLabel(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatCurrencyAmount(amount: number, currency = 'USD'): string {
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

export function estimatePartyFare(
  basePrice: number,
  adults: number,
  children: number,
  infants: number,
): number {
  const adultAndChild = basePrice * (adults + children);
  const infantFare = Math.round(basePrice * 100 * 0.1) / 100;
  return Number((adultAndChild + infantFare * infants).toFixed(2));
}

export function buildFlightCheckoutUrl(params: {
  flightId: string;
  cabin: CabinClass;
  adults: number;
  children: number;
  infants: number;
  returnFlightId?: string;
  returnCabin?: string;
}): string {
  const sp = new URLSearchParams({
    flightId: params.flightId,
    cabin: params.cabin,
    adults: String(params.adults),
    children: String(params.children),
    infants: String(params.infants),
  });
  if (params.returnFlightId) {
    sp.set('returnFlightId', params.returnFlightId);
    if (params.returnCabin) sp.set('returnCabin', params.returnCabin);
  }
  return `/bookings/flights/new?${sp.toString()}`;
}
