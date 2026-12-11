import { apiFetch } from "@/lib/api/client";
import { ItineraryVisibility } from "@/types/enums";

export interface ManagedItinerary {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  displayCurrency: string;
  countries: string[];
  visibility: ItineraryVisibility;
  days: { _id: string; dayNumber: number; cityName?: string }[];
}
export interface MyItinerariesResult {
  items: ManagedItinerary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export interface ItineraryMetadataInput {
  title: string;
  description: string;
  startDate: string;
  displayCurrency: string;
  countries: string[];
  visibility?: ItineraryVisibility;
}
export const itineraryManagementApi = {
  create: (body: ItineraryMetadataInput) =>
    apiFetch<ManagedItinerary>("/itineraries", { method: "POST", body }),
  update: (id: string, body: Partial<ItineraryMetadataInput>) =>
    apiFetch<ManagedItinerary>(`/itineraries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body,
    }),
  remove: (id: string) =>
    apiFetch(`/itineraries/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
