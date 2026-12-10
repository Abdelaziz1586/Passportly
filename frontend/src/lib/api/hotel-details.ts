import type { PaginatedResponse } from "@/types/api";

export interface HotelDetail {
  _id: string;
  name: string;
  description?: string;
  address: string;
  cityName?: string;
  countryCode?: string;
  starRating: number;
  amenities: string[];
  images: { url: string }[];
  baseCurrency: string;
  averageRating: number;
  reviewCount: number;
  policies: {
    checkInTime: string;
    checkOutTime: string;
    allowCancellation: boolean;
    cancellationTiers: {
      daysBeforeCheckIn: number;
      refundPercentage: number;
    }[];
    childrenAllowed: boolean;
    petsAllowed: boolean;
    smokingAllowed: boolean;
    termsText?: string;
  };
}
export interface AvailableHotelRoom {
  _id: string;
  name: string;
  roomType: string;
  description?: string;
  numberOfBeds: number;
  bedConfiguration?: string;
  maxOccupancy: number;
  maxAdults?: number;
  maxChildren?: number;
  amenities: string[];
  images: { url: string }[];
  minimumAvailableUnits: number;
  nights: number;
  totalStayPrice: number;
  averagePricePerNight: number;
  currency: string;
  nightlyPrices: { date: string; price: number }[];
}
export interface PublicHotelReview {
  _id: string;
  rating: number;
  title?: string;
  comment?: string;
  authorName: string;
  createdAt: string;
  moderatorReply?: { replyText: string; repliedAt: string } | null;
}
export type HotelReviewPage = PaginatedResponse<PublicHotelReview> & {
  averageRating: number;
  reviewCount: number;
  ratingBreakdown: Record<string, number>;
};
export interface HotelCalendar {
  rooms: {
    roomId: string;
    name: string;
    isActive: boolean;
    dates: {
      date: string;
      status: "Available" | "Booked" | "Blocked" | "Unavailable";
      availableUnits: number;
      pricePerNight: number;
      currency: string;
    }[];
  }[];
}
export interface DetailStay {
  checkIn: string;
  checkOut: string;
  guests: string;
  roomPage: number;
  reviewPage: number;
}
export function validDetailDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}
export function validateDetailStay(stay: DetailStay): string | null {
  if (!validDetailDate(stay.checkIn) || !validDetailDate(stay.checkOut))
    return "Choose valid check-in and check-out dates.";
  if (stay.checkIn < new Date().toISOString().slice(0, 10))
    return "Check-in must be today or later.";
  const nights =
    (Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / 86400000;
  if (nights < 1 || nights > 366)
    return "Choose a stay between 1 and 366 nights. Check-out is exclusive.";
  if (
    !/^\d+$/.test(stay.guests) ||
    Number(stay.guests) < 1 ||
    Number(stay.guests) > 2000
  )
    return "Enter between 1 and 2000 guests.";
  return null;
}
