import { apiFetch } from "@/lib/api/client";

export interface PublicActivity {
  _id: string;
  title: string;
  description?: string;
  locationName?: string;
  startTime?: string;
  endTime?: string;
  images?: { _id: string; url: string; caption?: string }[];
}
export interface PublicDay {
  _id: string;
  dayNumber: number;
  date: string;
  cityName?: string;
  title?: string;
  notes?: string;
  activities?: PublicActivity[];
}
export interface PublicItinerary {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  days: PublicDay[];
  displayCurrency: string;
  cloneCount: number;
  user: string | { _id: string; firstName?: string; lastName?: string };
  clonedFromItinerary?: string | null;
  clonedFromUser?: string | null;
}
export interface PublicItineraryResults {
  items: PublicItinerary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export function authorName(itinerary: PublicItinerary): string {
  return typeof itinerary.user === "object"
    ? [itinerary.user.firstName, itinerary.user.lastName]
        .filter(Boolean)
        .join(" ") || "Traveler"
    : "Traveler";
}
export function clonePublicItinerary(id: string): Promise<{ _id: string }> {
  return apiFetch(`/itineraries/${encodeURIComponent(id)}/clone`, {
    method: "POST",
  });
}
