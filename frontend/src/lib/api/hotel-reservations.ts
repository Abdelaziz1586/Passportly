import type { PaginatedResponse } from "@/types/api";
import { BookingStatus, type PaymentStatus } from "@/types/enums";
export interface HotelReservation {
  _id: string;
  bookingReference: string;
  primaryGuestName: string;
  primaryGuestEmail?: string;
  primaryGuestPhone?: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guestCount: number;
  totalPrice: number;
  currency: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus | null;
  createdAt?: string;
  specialRequests?: string;
  rooms: {
    room: string;
    roomName: string;
    quantity: number;
    adults?: number;
    childrenAges?: number[];
    guestCount?: number;
    subtotal: number;
  }[];
}
export type HotelReservationPage = PaginatedResponse<HotelReservation>;
export interface ReservationFilters {
  status: string;
  startDate: string;
  endDate: string;
  sortBy: string;
  sortOrder: string;
  page: string;
  limit: string;
}
export type ReservationParams = Record<string, string | string[] | undefined>;
const first = (value: ReservationParams[string]) =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
export function readReservationFilters(
  params: ReservationParams,
): ReservationFilters {
  return {
    status: first(params.status),
    startDate: first(params.startDate),
    endDate: first(params.endDate),
    sortBy: first(params.sortBy) || "checkInDate",
    sortOrder: first(params.sortOrder) || "asc",
    page: first(params.page) || "1",
    limit: first(params.limit) || "10",
  };
}
const isDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};
export function reservationFilterError(
  filters: ReservationFilters,
): string | null {
  if (
    filters.status &&
    !Object.values(BookingStatus).includes(filters.status as BookingStatus)
  )
    return "Choose a valid booking status.";
  for (const value of [filters.startDate, filters.endDate])
    if (value && !isDate(value)) return "Enter valid stay-overlap dates.";
  if (
    filters.startDate &&
    filters.endDate &&
    (filters.endDate <= filters.startDate ||
      (Date.parse(filters.endDate) - Date.parse(filters.startDate)) / 86400000 >
        366)
  )
    return "The overlap end must be after its start, with at most 366 days between them.";
  if (
    !["checkInDate", "checkOutDate", "createdAt", "status"].includes(
      filters.sortBy,
    ) ||
    !["asc", "desc"].includes(filters.sortOrder)
  )
    return "Choose a supported sort option.";
  if (
    !/^\d+$/.test(filters.page) ||
    Number(filters.page) < 1 ||
    Number(filters.page) > 1000000 ||
    !["10", "25", "50"].includes(filters.limit)
  )
    return "Choose a valid page and page size.";
  return null;
}
export function reservationApiQuery(filters: ReservationFilters) {
  return {
    status: filters.status || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    page: Number(filters.page),
    limit: Number(filters.limit),
  };
}
export function reservationHref(filters: ReservationFilters) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  return `/moderator/hotel/reservations?${query}`;
}
export const reservationStatusLabel = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");
