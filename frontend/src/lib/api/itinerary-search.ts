import { apiFetch } from "@/lib/api/client";
export interface SearchDay {
  _id: string;
  dayNumber: number;
  date: string;
  cityName?: string;
  city?: string | null;
}
export interface SearchPlan {
  _id: string;
  title: string;
  days: SearchDay[];
}
export interface ContextHotel {
  _id: string;
  name: string;
  description?: string;
  address: string;
  starRating: number;
  cityName?: string;
  averageRating?: number;
}
export interface HotelSuggestions {
  stays: {
    cityId: string;
    cityName?: string;
    checkInDate: string;
    checkOutDate: string;
    startDay: number;
    endDay: number;
    hotels: ContextHotel[];
  }[];
}
export interface ContextAirport {
  _id: string;
  name: string;
  iataCode: string;
  timezone?: string;
}
export interface FlightSuggestions {
  routes: {
    departureCityId: string;
    arrivalCityId: string;
    departureDate: string;
  }[];
  flights: {
    _id: string;
    flightNumber: string;
    airline: { name: string; iataCode: string };
    departureAirport: ContextAirport;
    arrivalAirport: ContextAirport;
    departureTime: string;
    arrivalTime: string;
  }[];
}
export interface DayRange {
  startDay: number;
  endDay: number;
}
export const itinerarySearchApi = {
  hotels: (id: string, range: DayRange, signal?: AbortSignal) =>
    apiFetch<HotelSuggestions>(
      `/itineraries/${encodeURIComponent(id)}/hotels`,
      { query: { ...range }, signal },
    ),
  flights: (id: string, range: DayRange, signal?: AbortSignal) =>
    apiFetch<FlightSuggestions>(
      `/itineraries/${encodeURIComponent(id)}/flights`,
      { query: { ...range }, signal },
    ),
};
export function airportTime(value: string, airport: ContextAirport): string {
  try {
    return `${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: airport.timezone || "UTC" }).format(new Date(value))} (${airport.timezone || "UTC"})`;
  } catch {
    return `${value} (UTC)`;
  }
}
