import type { Metadata } from "next";
import { HotelSearchView } from "@/components/hotels/HotelSearchView";
import { getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import {
  hotelSearchApiQuery,
  readHotelSearch,
  validateHotelSearch,
  type HotelSearchPage,
  type HotelSearchParams,
} from "@/lib/api/hotels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Find a hotel",
  description:
    "Search hotels by destination, dates and guests. Compare live room availability, prices and reviews.",
};

export default async function HotelsPage({
  searchParams,
}: {
  searchParams: Promise<HotelSearchParams>;
}) {
  const params = await searchParams;
  const query = readHotelSearch(params);
  // Pre-filled destination links (e.g. /hotels?search=Egypt from Home) should populate
  // the destination input without triggering premature check-in/check-out validation errors.
  const hasExplicitSearch =
    Boolean(query.checkIn) ||
    Boolean(query.checkOut) ||
    Boolean(params.checkIn) ||
    Boolean(params.checkOut) ||
    Boolean(params.checkInDate) ||
    Boolean(params.checkOutDate) ||
    Boolean(params.guests) ||
    Boolean(params.rooms) ||
    Boolean(params.starRating) ||
    Boolean(params.minPrice) ||
    Boolean(params.maxPrice) ||
    Boolean(params.minRating) ||
    Boolean(params.amenities);
  const searched = hasExplicitSearch;
  const errors = searched ? validateHotelSearch(query) : {};
  let results: HotelSearchPage | null = null;
  let error: string | null = null;
  if (searched && Object.keys(errors).length === 0) {
    try {
      results = await serverApiFetch<HotelSearchPage>("/hotels/search", {
        query: hotelSearchApiQuery(query),
      });
    } catch (cause) {
      error = getErrorMessage(
        cause,
        "Hotel search is temporarily unavailable. Please try again.",
      );
    }
  }
  return (
    <HotelSearchView
      key={JSON.stringify(query)}
      query={query}
      results={results}
      error={error}
      initialErrors={errors}
      searched={searched}
    />
  );
}
