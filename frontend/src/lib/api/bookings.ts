import { API_BASE_URL, apiFetch } from '@/lib/api/client';
import {
  BookingStatus,
  CabinClass,
  FlightStatus,
  PassengerType,
  PaymentStatus,
  RefundStatus,
  TripType,
} from '@/types/enums';

export type PassengerGender = 'MALE' | 'FEMALE' | 'OTHER';

export interface PublicAirportSummary {
  _id?: string;
  id?: string;
  iataCode: string;
  name: string;
  city?: string | null;
  countryCode?: string;
  timezone: string;
}

export interface AirportLocalTime {
  utc: string;
  local: string;
  timezone: string;
  utcOffset?: string;
}

export interface AirlineBaggagePolicy {
  carryOnIncluded?: number;
  carryOnMaxWeightKg?: number;
  checkedBagsIncluded?: number;
  checkedBagMaxWeightKg?: number;
  extraBagFee?: number;
  currency?: string;
}

export interface AirlineCancellationTier {
  daysBeforeDeparture: number;
  refundPercentage: number;
}

export interface PublicAirlineSummary {
  id: string;
  name: string;
  iataCode: string;
  icaoCode?: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive: boolean;
  baggagePolicy?: AirlineBaggagePolicy;
  cancellationPolicy?: {
    tiers: AirlineCancellationTier[] | null;
  };
}

export interface PublicCabinSummary {
  id: string;
  cabinClass: CabinClass;
  basePrice: number;
  currency: string;
  availableSeats: number;
  checkedBagsIncluded: number;
  checkedBagMaxWeightKg: number;
}

export interface PublicFlightDetails {
  id: string;
  flightNumber: string;
  airline: PublicAirlineSummary;
  departureAirport: PublicAirportSummary;
  arrivalAirport: PublicAirportSummary;
  departureTime: AirportLocalTime | string;
  arrivalTime: AirportLocalTime | string;
  durationMinutes: number;
  stopsCount: number;
  aircraftType?: string | null;
  status: FlightStatus;
  cabins: PublicCabinSummary[];
}

export interface HoldLegInput {
  flightId: string;
  cabinClass: CabinClass;
}

export interface HoldSeatsInput {
  tripType: TripType;
  legs: HoldLegInput[];
  adults: number;
  children?: number;
  infants?: number;
}

export interface FlightHoldLegResponse {
  flightId: string;
  cabinClass: CabinClass;
  departureTime: string;
  arrivalTime: string;
  unitPrice: number;
}

export interface FlightBookingPassengerCounts {
  adults: number;
  children: number;
  infants: number;
  totalSeatsRequired: number;
}

export interface FlightHoldResponse {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  tripType: TripType;
  holdExpiresAt: string;
  passengerCounts: FlightBookingPassengerCounts;
  legs: FlightHoldLegResponse[];
  baseFareTotal: number;
  totalPrice: number;
  currency: string;
}

export interface PassengerDetailsInput {
  firstName: string;
  lastName: string;
  type: PassengerType;
  dateOfBirth: string;
  gender: PassengerGender;
  passportNumber: string;
  passportExpiry: string;
  nationality: string;
  extraBaggageCount?: number;
  extraBaggageWeightKg?: number;
}

export interface CreateFlightBookingInput {
  bookingId: string;
  passengers: PassengerDetailsInput[];
}

export interface FlightBookingPassengerResponse {
  id: string | null;
  firstName: string;
  lastName: string;
  type: PassengerType;
  dateOfBirth: string | null;
  gender: string | null;
  passportNumber: string;
  passportExpiry: string | null;
  nationality: string | null;
  extraBaggageCount: number;
  extraBaggageFee: number;
}

export interface FlightBookingResponse {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  tripType: TripType;
  holdExpiresAt: string;
  passengerCounts: FlightBookingPassengerCounts;
  passengers: FlightBookingPassengerResponse[];
  legs: FlightHoldLegResponse[];
  baseFareTotal: number;
  extraBaggageTotal: number;
  taxesAndFees: number;
  totalPrice: number;
  currency: string;
  policies: Record<string, unknown> | null;
  createdAt: string;
}

export function formatMoney(amount: number | null | undefined, currency = 'USD'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '—';
  }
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

export function formatDuration(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatCabinLabel(cabin: CabinClass | string): string {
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

const MONTH_SHORT = [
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

export function formatUtcDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });
}

export function formatAirportTimeDisplay(
  time: AirportLocalTime | string | null | undefined,
  timezone?: string | null,
): string {
  if (!time) return '—';

  const raw = typeof time === 'string' ? time.trim() : (time.local || time.utc || '').trim();
  const effectiveTz = timezone || (typeof time === 'object' ? time.timezone : undefined);

  // If the string already carries a non-UTC airport offset (e.g. "2027-06-15T15:30:00+01:00"),
  // format its embedded airport wall-clock time strictly without browser timezone shift.
  const offsetMatch =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(?:\.\d+)?([+-]\d{2}:\d{2})$/.exec(raw);
  if (offsetMatch) {
    const [, year, month, day, hour, minute, offset] = offsetMatch;
    const monthLabel = MONTH_SHORT[Number(month) - 1] ?? month;
    const tzLabel = effectiveTz ? `${effectiveTz} (UTC${offset})` : `UTC${offset}`;
    return `${monthLabel} ${Number(day)}, ${year}, ${hour}:${minute} ${tzLabel}`;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  if (effectiveTz) {
    try {
      const formatted = parsed.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: effectiveTz,
      });
      return `${formatted} (${effectiveTz})`;
    } catch {
      // Fallback to UTC below if timezone is unrecognized
    }
  }

  return `${formatUtcDateTime(raw)} UTC`;
}

export async function getFlightDetails(flightId: string): Promise<PublicFlightDetails> {
  return apiFetch<PublicFlightDetails>(`/flights/${encodeURIComponent(flightId)}`);
}

export async function holdFlightSeats(payload: HoldSeatsInput): Promise<FlightHoldResponse> {
  return apiFetch<FlightHoldResponse>('/flight-bookings/hold', {
    method: 'POST',
    body: payload,
  });
}

export async function createFlightBooking(
  payload: CreateFlightBookingInput,
): Promise<FlightBookingResponse> {
  return apiFetch<FlightBookingResponse>('/flight-bookings', {
    method: 'POST',
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// Hotel Details & Hotel Multi-Room Checkout (HTL-16, HTL-18)
// ---------------------------------------------------------------------------

export interface PublicHotelRoomSummary {
  _id?: string;
  id?: string;
  name: string;
  roomType?: string;
  numberOfBeds?: number;
  bedConfiguration?: string;
  maxOccupancy: number;
  maxAdults?: number;
  maxChildren?: number;
  basePricePerNight: number;
  currency: string;
  amenities?: string[];
  totalUnits?: number;
}

export interface AvailableHotelRoomQuote {
  roomId?: string;
  _id?: string;
  id?: string;
  name?: string;
  maxOccupancy?: number;
  totalPrice?: number;
  averagePricePerNight?: number;
  availableUnits?: number;
  currency?: string;
}

export interface PublicHotelDetails {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  starRating?: number;
  address?: string;
  cityName?: string;
  countryCode?: string;
  currency?: string;
  checkInTime?: string;
  checkOutTime?: string;
  policies?: Record<string, unknown>;
  rooms?: {
    data: PublicHotelRoomSummary[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  availableRooms?: AvailableHotelRoomQuote[];
}

export interface HotelRoomSelectionInput {
  roomId: string;
  adults: number;
  childrenAges?: number[];
}

export interface CreateHotelBookingInput {
  hotelId: string;
  checkInDate: string;
  checkOutDate: string;
  rooms: HotelRoomSelectionInput[];
  primaryGuestName: string;
  primaryGuestEmail: string;
  primaryGuestPhone?: string;
  specialRequests?: string;
}

export interface HotelReservedRoomResponse {
  roomId: string;
  roomName: string;
  adults: number;
  childrenAges: number[];
  guestCount: number;
  nights: number;
  averagePricePerNight: number;
  subtotal: number;
}

export interface HotelBookingResponse {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  hotelId: string;
  hotelName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  holdExpiresAt: string | null;
  rooms: HotelReservedRoomResponse[];
  guestCount: number;
  primaryGuestName: string;
  primaryGuestEmail: string;
  primaryGuestPhone: string | null;
  specialRequests: string | null;
  totalPrice: number;
  currency: string;
  policies: Record<string, unknown>;
  createdAt: string;
}

export async function getHotelDetailsForCheckout(
  hotelId: string,
  checkInDate?: string,
  checkOutDate?: string,
): Promise<PublicHotelDetails> {
  return apiFetch<PublicHotelDetails>(`/hotels/${encodeURIComponent(hotelId)}`, {
    query: {
      ...(checkInDate && checkOutDate ? { checkInDate, checkOutDate } : {}),
      limit: 50,
    },
  });
}

export async function createHotelBooking(
  payload: CreateHotelBookingInput,
): Promise<HotelBookingResponse> {
  return apiFetch<HotelBookingResponse>('/hotel-bookings', {
    method: 'POST',
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// My Flight Bookings, E-Ticket & Cancellation (FLT-23, FLT-25, FLT-26, PAY-03)
// ---------------------------------------------------------------------------

export interface FlightBookingListItem {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  tripType: TripType;
  holdExpiresAt: string;
  passengerCounts: FlightBookingPassengerCounts;
  passengers: FlightBookingPassengerResponse[];
  legs: FlightHoldLegResponse[];
  baseFareTotal: number;
  extraBaggageTotal: number;
  taxesAndFees: number;
  totalPrice: number;
  currency: string;
  policies: Record<string, unknown> | null;
  createdAt: string;
}

export interface FlightBookingListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface FlightBookingListResponse {
  data: FlightBookingListItem[];
  meta: FlightBookingListMeta;
}

export interface FlightBookingDetailsLeg {
  segment: number;
  flightId: string;
  flightNumber: string | null;
  airline: { id: string; name: string; iataCode: string } | null;
  flightStatus: FlightStatus | null;
  departureAirport: { iataCode: string; name: string; timezone: string } | null;
  arrivalAirport: { iataCode: string; name: string; timezone: string } | null;
  cabinClass: CabinClass;
  departureTime: string;
  arrivalTime: string;
  unitPrice: number | null;
  seatNumbers: string[];
}

export interface FlightBookingDetailsPassenger {
  id: string | null;
  firstName: string;
  lastName: string;
  type: PassengerType;
  dateOfBirth: string | null;
  gender: string | null;
  passportNumber: string;
  passportExpiry: string | null;
  nationality: string | null;
  extraBaggageCount: number;
  extraBaggageFee: number | null;
  eTicketNumber: string | null;
  seatAssignments: string[];
}

export interface BookingPaymentSummary {
  id: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  paidAt: string | null;
}

export interface BookingRefundSummary {
  id: string;
  status: RefundStatus;
  amount: number;
  currency: string;
  reason: string | null;
  policyCalculationNotes: string | null;
  processedAt: string | null;
}

export interface FlightBookingDetails {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  tripType: TripType;
  holdExpiresAt: string | null;
  passengerCounts: FlightBookingPassengerCounts;
  passengers: FlightBookingDetailsPassenger[];
  legs: FlightBookingDetailsLeg[];
  baseFareTotal: number | null;
  extraBaggageTotal: number | null;
  taxesAndFees: number | null;
  totalPrice: number | null;
  currency: string;
  policies: Record<string, unknown> | null;
  policyAcceptedAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  refundAmount: number | null;
  payment: BookingPaymentSummary | null;
  refund: BookingRefundSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface ETicketEndpoint {
  airport: {
    iataCode: string;
    name: string;
    city: string | null;
    timezone: string;
  };
  utc: string;
  localTime: string;
  utcOffset: string;
}

export interface ETicketLeg {
  segment: number;
  flightId: string;
  flightNumber: string;
  airline: { id: string; name: string; iataCode: string };
  cabinClass: CabinClass;
  durationMinutes: number;
  departure: ETicketEndpoint;
  arrival: ETicketEndpoint;
  seatNumbers: string[];
}

export interface ETicketPassenger {
  firstName: string;
  lastName: string;
  type: PassengerType;
  eTicketNumber: string | null;
  passportNumber: string;
  extraBaggageCount: number;
  seatAssignments: string[];
}

export interface ETicketResponse {
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
  tripType: TripType;
  issuedAt: string | null;
  passengers: ETicketPassenger[];
  legs: ETicketLeg[];
  totalPrice: number | null;
  currency: string;
}

export interface FlightCancellationPreview {
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
  departureTime: string;
  daysRemaining: number;
  totalPrice: number;
  currency: string;
  tierApplied: {
    daysBeforeDeparture: number;
    refundPercentage: number;
  } | null;
  refundPercentage: number;
  refundAmount: number;
  policyCalculationNotes: string;
}

export interface CancellationResult {
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
  cancelledAt: string;
  refundPercentage: number;
  refundAmount: number;
  currency: string;
  policyCalculationNotes: string;
  refund: {
    id: string;
    status: RefundStatus;
    amount: number;
    currency: string;
  } | null;
}

export function getFlightETicketPdfUrl(bookingId: string): string {
  return `${API_BASE_URL}/flight-bookings/${encodeURIComponent(bookingId)}/e-ticket?format=pdf`;
}

export async function listFlightBookings(params?: {
  page?: number;
  limit?: number;
  status?: string;
  sortBy?: 'createdAt' | 'departureDate' | 'totalPrice';
  sortOrder?: 'asc' | 'desc';
}): Promise<FlightBookingListResponse> {
  return apiFetch<FlightBookingListResponse>('/flight-bookings', {
    query: params,
  });
}

export async function getFlightBookingDetails(bookingId: string): Promise<FlightBookingDetails> {
  return apiFetch<FlightBookingDetails>(`/flight-bookings/${encodeURIComponent(bookingId)}`);
}

export async function getFlightETicket(bookingId: string): Promise<ETicketResponse> {
  return apiFetch<ETicketResponse>(`/flight-bookings/${encodeURIComponent(bookingId)}/e-ticket`);
}

export async function getFlightCancellationPreview(
  bookingId: string,
): Promise<FlightCancellationPreview> {
  return apiFetch<FlightCancellationPreview>(
    `/flight-bookings/${encodeURIComponent(bookingId)}/cancellation-preview`,
  );
}

export async function cancelFlightBooking(
  bookingId: string,
  payload: { confirm: true; reason?: string; expectedRefundAmount?: number },
): Promise<CancellationResult> {
  return apiFetch<CancellationResult>(`/flight-bookings/${encodeURIComponent(bookingId)}/cancel`, {
    method: 'POST',
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// My Hotel Bookings, Cancellation Preview & Refunds (HTL-20, HTL-21, PAY-03)
// ---------------------------------------------------------------------------

export type HotelBookingGroup = 'upcoming' | 'past' | 'cancelled';

export interface HotelListRoomItem {
  roomId: string;
  roomName: string;
  guestCount: number;
  subtotal: number;
}

export interface HotelBookingListItem {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  group: HotelBookingGroup;
  hotelId: string;
  hotelName: string | null;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  rooms: HotelListRoomItem[];
  guestCount: number;
  totalPrice: number;
  currency: string;
  holdExpiresAt: string | null;
  createdAt: string;
}

export interface HotelBookingListResponse {
  data: HotelBookingListItem[];
  meta: FlightBookingListMeta;
}

export interface HotelDetailsRoomItem {
  roomId: string;
  roomName: string;
  adults: number;
  childrenAges: number[];
  guestCount: number;
  nights: number;
  averagePricePerNight: number | null;
  subtotal: number | null;
}

export interface HotelBookingDetails {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  group: HotelBookingGroup;
  hotelId: string;
  hotelName: string | null;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  holdExpiresAt: string | null;
  rooms: HotelDetailsRoomItem[];
  guestCount: number;
  primaryGuestName: string;
  primaryGuestEmail: string | null;
  primaryGuestPhone: string | null;
  specialRequests: string | null;
  totalPrice: number | null;
  currency: string;
  policies: Record<string, unknown> | null;
  policyAcceptedAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  refundAmount: number | null;
  payment: BookingPaymentSummary | null;
  refund: BookingRefundSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface HotelCancellationPreview {
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
  checkInDate: string;
  daysRemaining: number;
  totalPrice: number;
  currency: string;
  tierApplied: {
    daysBeforeCheckIn: number;
    refundPercentage: number;
  } | null;
  refundPercentage: number;
  refundAmount: number;
  policyCalculationNotes: string;
}

export async function listHotelBookings(params?: {
  page?: number;
  limit?: number;
  group?: HotelBookingGroup;
  status?: string;
  sortBy?: 'createdAt' | 'checkInDate' | 'totalPrice';
  sortOrder?: 'asc' | 'desc';
}): Promise<HotelBookingListResponse> {
  return apiFetch<HotelBookingListResponse>('/hotel-bookings', {
    query: params,
  });
}

export async function getHotelBookingDetails(bookingId: string): Promise<HotelBookingDetails> {
  return apiFetch<HotelBookingDetails>(`/hotel-bookings/${encodeURIComponent(bookingId)}`);
}

export async function getHotelCancellationPreview(
  bookingId: string,
): Promise<HotelCancellationPreview> {
  return apiFetch<HotelCancellationPreview>(
    `/hotel-bookings/${encodeURIComponent(bookingId)}/cancellation-preview`,
  );
}

export async function cancelHotelBooking(
  bookingId: string,
  payload: { confirm: true; reason?: string; expectedRefundAmount?: number },
): Promise<CancellationResult> {
  return apiFetch<CancellationResult>(`/hotel-bookings/${encodeURIComponent(bookingId)}/cancel`, {
    method: 'POST',
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// Bonus: Flight Seat Map & Change Flight (FLT-27, FLT-28)
// ---------------------------------------------------------------------------

export interface SeatMapPassengerSeat {
  passengerId: string;
  seat: string;
}

export interface SeatMapLeg {
  legIndex: number;
  flightId: string;
  flightNumber: string;
  cabinClass: CabinClass;
  seatLetters: string[];
  firstRow: number;
  lastRow: number;
  totalSeats: number;
  takenSeats: string[];
  yourSeats: SeatMapPassengerSeat[];
  selectable: boolean;
}

export interface SeatMapResponse {
  bookingId: string;
  bookingReference: string;
  legs: SeatMapLeg[];
}

export interface SelectSeatInput {
  passengerId: string;
  seat: string;
  legIndex?: number;
}

export interface SeatSelectionResponse {
  bookingId: string;
  bookingReference: string;
  legIndex: number;
  flightId: string;
  cabinClass: CabinClass;
  passengerId: string;
  seat: string;
  previousSeat: string | null;
  legSeats: string[];
}

export interface ChangedLegInput {
  legIndex: number;
  flightId: string;
}

export interface ChangeLegSide {
  flightId: string;
  flightNumber: string;
  departureTime: string;
  arrivalTime: string;
}

export interface ChangeLegQuote {
  legIndex: number;
  cabinClass: CabinClass;
  from: ChangeLegSide;
  to: ChangeLegSide;
  newFare: number;
  newAirline: string;
  newCancellationTiers: AirlineCancellationTier[];
  newExtraBagFee: number;
}

export interface ChangeQuoteResponse {
  bookingId: string;
  bookingReference: string;
  currency: string;
  currentTotal: number;
  newTotal: number;
  difference: number;
  outcome: 'PAY_DIFFERENCE' | 'REFUND_DIFFERENCE' | 'NO_DIFFERENCE';
  legs: ChangeLegQuote[];
}

export interface ChangePaymentPayload {
  paymentId: string;
  clientSecret: string;
  stripePaymentIntentId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  expiresAt: string;
}

export interface ChangeFlightResponse extends ChangeQuoteResponse {
  changeId: string;
  changeStatus: 'APPLIED' | 'PENDING_PAYMENT';
  bookingStatus: BookingStatus;
  payment: ChangePaymentPayload | null;
  refund: {
    id: string;
    status: RefundStatus;
    amount: number;
    currency: string;
  } | null;
}

export interface ReplacementFlightCandidate {
  id: string;
  flightNumber: string;
  airlineName: string;
  departureTime: string;
  arrivalTime: string;
  price: number | null;
  currency: string;
}

export async function getFlightSeatMap(bookingId: string): Promise<SeatMapResponse> {
  return apiFetch<SeatMapResponse>(`/flight-bookings/${encodeURIComponent(bookingId)}/seat-map`);
}

export async function selectFlightSeat(
  bookingId: string,
  payload: SelectSeatInput,
): Promise<SeatSelectionResponse> {
  return apiFetch<SeatSelectionResponse>(`/flight-bookings/${encodeURIComponent(bookingId)}/seat`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function previewFlightChange(
  bookingId: string,
  legs: ChangedLegInput[],
): Promise<ChangeQuoteResponse> {
  return apiFetch<ChangeQuoteResponse>(
    `/flight-bookings/${encodeURIComponent(bookingId)}/change-flight-preview`,
    {
      method: 'POST',
      body: { legs },
    },
  );
}

export async function confirmFlightChange(
  bookingId: string,
  payload: {
    legs: ChangedLegInput[];
    acceptPolicies: true;
    expectedDifference?: number;
  },
): Promise<ChangeFlightResponse> {
  return apiFetch<ChangeFlightResponse>(
    `/flight-bookings/${encodeURIComponent(bookingId)}/change-flight`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

export async function searchReplacementFlights(params: {
  origin: string;
  destination: string;
  departureDate: string;
  cabinClass?: CabinClass;
  adults?: number;
  children?: number;
  infants?: number;
}): Promise<ReplacementFlightCandidate[]> {
  const raw = await apiFetch<Record<string, unknown>>('/flights/search', {
    query: {
      origin: params.origin,
      destination: params.destination,
      departureDate: params.departureDate,
      cabinClass: params.cabinClass,
      adults: params.adults ?? 1,
      children: params.children ?? 0,
      infants: params.infants ?? 0,
      limit: 20,
    },
  });

  const list = Array.isArray(raw.outbound)
    ? raw.outbound
    : Array.isArray(raw.data)
      ? raw.data
      : [];

  return list
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const id = String(obj.id ?? obj._id ?? '');
      if (!id) return null;
      const airlineObj =
        obj.airline && typeof obj.airline === 'object'
          ? (obj.airline as Record<string, unknown>)
          : null;
      const depObj =
        obj.departureTime && typeof obj.departureTime === 'object'
          ? (obj.departureTime as Record<string, unknown>)
          : null;
      const arrObj =
        obj.arrivalTime && typeof obj.arrivalTime === 'object'
          ? (obj.arrivalTime as Record<string, unknown>)
          : null;
      const cabins = Array.isArray(obj.cabins) ? obj.cabins : [];
      const matchingCabin = cabins.find(
        (c) =>
          c &&
          typeof c === 'object' &&
          (c as Record<string, unknown>).cabinClass === params.cabinClass,
      ) as Record<string, unknown> | undefined;
      const fallbackCabin = cabins[0] as Record<string, unknown> | undefined;
      const chosenCabin = matchingCabin || fallbackCabin;

      return {
        id,
        flightNumber: String(obj.flightNumber ?? 'Flight'),
        airlineName: String(airlineObj?.name ?? 'Airline'),
        departureTime: String(depObj?.local ?? depObj?.utc ?? obj.departureTime ?? ''),
        arrivalTime: String(arrObj?.local ?? arrObj?.utc ?? obj.arrivalTime ?? ''),
        price:
          typeof chosenCabin?.basePrice === 'number'
            ? chosenCabin.basePrice
            : typeof obj.price === 'number'
              ? obj.price
              : null,
        currency: String(chosenCabin?.currency ?? obj.currency ?? 'USD'),
      };
    })
    .filter((x): x is ReplacementFlightCandidate => x !== null);
}
