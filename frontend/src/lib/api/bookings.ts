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

export function formatAirportTimeDisplay(time: AirportLocalTime | string | null | undefined): string {
  if (!time) return '—';
  if (typeof time === 'string') {
    const parsed = new Date(time);
    if (Number.isNaN(parsed.getTime())) return time;
    return parsed.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return time.local || time.utc;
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
