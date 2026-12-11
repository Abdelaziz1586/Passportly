import { API_BASE_URL, apiFetch, parseApiError } from "@/lib/api/client";
import { BookingType } from "@/types/enums";
export interface ExtrasItinerary {
  _id: string;
  title: string;
  attachedFlightBookings: string[];
  attachedHotelBookings: string[];
}
export const itineraryExtrasApi = {
  attach: (id: string, bookingType: BookingType, bookingId: string) =>
    apiFetch<ExtrasItinerary>(
      `/itineraries/${encodeURIComponent(id)}/bookings`,
      { method: "POST", body: { bookingType, bookingId } },
    ),
};
/** Preserve PDF bytes; the shared JSON/text client intentionally does not decode binary responses. */
export async function downloadItineraryPdf(id: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/itineraries/${encodeURIComponent(id)}/pdf`,
    { credentials: "include", cache: "no-store" },
  );
  if (!response.ok) throw await parseApiError(response);
  if (!response.headers.get("content-type")?.includes("application/pdf"))
    throw new Error("The server did not return a PDF. Please try again.");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `itinerary-${id}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
