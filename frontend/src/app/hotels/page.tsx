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
  const searched = Object.keys(params).length > 0;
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
