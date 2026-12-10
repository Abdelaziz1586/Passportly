import { apiFetch } from "@/lib/api/client";
export interface ManagedRoom {
  _id: string;
  name: string;
  roomType: string;
  description?: string;
  numberOfBeds: number;
  bedConfiguration?: string;
  maxOccupancy: number;
  maxAdults?: number;
  maxChildren?: number;
  basePricePerNight: number;
  currency: string;
  amenities: string[];
  totalUnits: number;
  isActive: boolean;
}
export interface RoomFields {
  name: string;
  roomType: string;
  description: string;
  numberOfBeds: number;
  bedConfiguration: string;
  maxOccupancy: number;
  maxAdults: number;
  maxChildren: number;
  basePricePerNight: number;
  totalUnits: number;
  amenities: string[];
}
export interface ManagedNight {
  date: string;
  status: "Available" | "Booked" | "Blocked" | "Unavailable";
  availableUnits: number;
  pricePerNight: number;
  currency: string;
  bookedUnits: number;
  heldUnits: number;
  blockReason?: string;
  reservations: { bookingReference: string; status: string }[];
}
export interface ManagedCalendar {
  hotelId: string;
  startDate: string;
  endDate: string;
  rooms: {
    roomId: string;
    name: string;
    isActive: boolean;
    dates: ManagedNight[];
  }[];
}
export interface AvailabilityFields {
  startDate: string;
  endDate: string;
  totalUnits?: number;
  priceOverride?: number | null;
  isBlocked?: boolean;
  blockReason?: string;
}
export const hotelRoomManagementApi = {
  create: (hotel: string, body: RoomFields) =>
    apiFetch<ManagedRoom>(`/hotels/${hotel}/rooms`, { method: "POST", body }),
  update: (
    hotel: string,
    room: string,
    body: RoomFields | { isActive: true },
  ) =>
    apiFetch<ManagedRoom>(`/hotels/${hotel}/rooms/${room}`, {
      method: "PATCH",
      body,
    }),
  remove: (hotel: string, room: string) =>
    apiFetch<{ deleted: boolean; deactivated: boolean }>(
      `/hotels/${hotel}/rooms/${room}`,
      { method: "DELETE" },
    ),
  availability: (
    hotel: string,
    room: string,
    body: AvailabilityFields,
    initialize: boolean,
  ) =>
    apiFetch(`/hotels/${hotel}/rooms/${room}/availability`, {
      method: initialize ? "POST" : "PATCH",
      body,
    }),
};
export function validManagementDate(value: string) {
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}
export function managementRangeError(
  start: string,
  end: string,
): string | null {
  if (!validManagementDate(start) || !validManagementDate(end))
    return "Enter valid UTC calendar dates.";
  const nights = (Date.parse(end) - Date.parse(start)) / 86400000;
  return nights < 1 || nights > 366
    ? "Choose between 1 and 366 nights. End date is exclusive."
    : null;
}
