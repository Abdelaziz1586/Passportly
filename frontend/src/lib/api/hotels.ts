import { apiFetch } from "@/lib/api/client";
import type { PaginatedResponse } from "@/types/api";

export interface HotelSearchResult {
  _id: string;
  name: string;
  description?: string;
  address: string;
  cityName?: string;
  countryCode?: string;
  starRating: number;
  amenities: string[];
  images: { url: string; filename?: string }[];
  averageRating: number;
  reviewCount: number;
  pricePerNight: number;
  cheapestRoomStayPrice: number;
  currency: string;
  nights: number;
  availableRoomCount: number;
}

export interface HotelSearchForm {
  destination: string;
  city: string;
  country: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  rooms: string;
  starRating: string;
  minRating: string;
  minPrice: string;
  maxPrice: string;
  amenities: string;
  sortBy: string;
  sortOrder: string;
  page: string;
}

export type HotelSearchErrors = Partial<Record<keyof HotelSearchForm, string>>;
export type HotelSearchParams = Record<string, string | string[] | undefined>;
export type HotelSearchPage = PaginatedResponse<HotelSearchResult>;
const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

export function readHotelSearch(params: HotelSearchParams): HotelSearchForm {
  return {
    destination: first(params.destination || params.search).trim(),
    city: first(params.city),
    country: first(params.country),
    checkIn: first(params.checkIn || params.checkInDate),
    checkOut: first(params.checkOut || params.checkOutDate),
    guests: first(params.guests || params.guestCount) || "2",
    rooms: first(params.rooms || params.roomCount) || "1",
    starRating: first(params.starRating),
    minRating: first(params.minRating),
    minPrice: first(params.minPrice),
    maxPrice: first(params.maxPrice),
    amenities: (Array.isArray(params.amenities)
      ? params.amenities.join(",")
      : (params.amenities ?? "")
    ).trim(),
    sortBy: first(params.sortBy) || "price",
    sortOrder: first(params.sortOrder) || "asc",
    page: first(params.page) || "1",
  };
}

export function isHotelDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function validateHotelSearch(
  form: HotelSearchForm,
  today = new Date().toISOString().slice(0, 10),
): HotelSearchErrors {
  const errors: HotelSearchErrors = {};
  if (!form.destination.trim() && !form.city && !form.country)
    errors.destination = "Enter a city or country.";
  if (form.destination.length > 100)
    errors.destination = "Use at most 100 characters.";
  for (const key of ["city", "country"] as const)
    if (form[key] && !/^[a-f\d]{24}$/i.test(form[key]))
      errors.destination = "Choose a valid destination or enter its name.";
  if (!isHotelDate(form.checkIn) || form.checkIn < today)
    errors.checkIn = "Choose today or a future check-in date.";
  if (!isHotelDate(form.checkOut) || form.checkOut <= form.checkIn)
    errors.checkOut = "Check-out must be after check-in.";
  if (
    isHotelDate(form.checkIn) &&
    isHotelDate(form.checkOut) &&
    (Date.parse(form.checkOut) - Date.parse(form.checkIn)) / 86400000 > 366
  )
    errors.checkOut = "A stay can be at most 366 nights.";
  for (const [key, max] of [
    ["guests", 2000],
    ["rooms", 20],
    ["page", 1000000],
  ] as const) {
    if (
      !/^\d+$/.test(form[key]) ||
      Number(form[key]) < 1 ||
      Number(form[key]) > max
    )
      errors[key] = `Enter a whole number between 1 and ${max}.`;
  }
  for (const key of ["minPrice", "maxPrice"] as const)
    if (
      form[key] &&
      (!Number.isFinite(Number(form[key])) || Number(form[key]) < 0)
    )
      errors[key] = "Enter a nonnegative price.";
  if (
    form.minPrice &&
    form.maxPrice &&
    Number(form.minPrice) > Number(form.maxPrice)
  )
    errors.maxPrice = "Maximum price must be at least the minimum.";
  if (form.starRating && !["1", "2", "3", "4", "5"].includes(form.starRating))
    errors.starRating = "Choose a star class from 1 to 5.";
  if (
    form.minRating &&
    (!Number.isFinite(Number(form.minRating)) ||
      Number(form.minRating) < 1 ||
      Number(form.minRating) > 5)
  )
    errors.minRating = "Choose a rating between 1 and 5.";
  if (
    !["price", "rating", "starRating", "name"].includes(form.sortBy) ||
    !["asc", "desc"].includes(form.sortOrder)
  )
    errors.sortBy = "Choose a supported sort option.";
  const amenities = form.amenities
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (amenities.length > 50 || amenities.some((item) => item.length > 80))
    errors.amenities = "Use up to 50 amenities, each at most 80 characters.";
  return errors;
}

export function hotelSearchApiQuery(form: HotelSearchForm) {
  return {
    destination: form.destination || undefined,
    city: form.city || undefined,
    country: form.country || undefined,
    checkInDate: form.checkIn,
    checkOutDate: form.checkOut,
    guestCount: Number(form.guests),
    roomCount: Number(form.rooms),
    starRating: form.starRating ? Number(form.starRating) : undefined,
    minRating: form.minRating ? Number(form.minRating) : undefined,
    minPrice: form.minPrice ? Number(form.minPrice) : undefined,
    maxPrice: form.maxPrice ? Number(form.maxPrice) : undefined,
    amenities:
      form.amenities
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .join(",") || undefined,
    sortBy: form.sortBy,
    sortOrder: form.sortOrder,
    page: Number(form.page),
    limit: 10,
  };
}

export function hotelSearchHref(form: HotelSearchForm): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(form))
    if (value !== "") params.set(key, value);
  return `/hotels?${params.toString()}`;
}

export function hotelDetailsHref(id: string, form: HotelSearchForm): string {
  const params = new URLSearchParams({
    checkIn: form.checkIn,
    checkOut: form.checkOut,
    guests: form.guests,
    roomCount: form.rooms,
  });
  return `/hotels/${encodeURIComponent(id)}?${params.toString()}`;
}

export const hotelsApi = {
  search: (form: HotelSearchForm) =>
    apiFetch<HotelSearchPage>("/hotels/search", {
      query: hotelSearchApiQuery(form),
    }),
};
