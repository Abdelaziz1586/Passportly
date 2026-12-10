import type { Metadata } from 'next';
import { FlightSearchView } from '@/components/flights/FlightSearchView';
import { getErrorMessage } from '@/lib/api/client';
import { serverApiFetch } from '@/lib/api/server';
import {
  flightSearchApiQuery,
  readFlightSearch,
  validateFlightSearch,
  type FlightSearchParams,
  type FlightSearchResponse,
} from '@/lib/api/flights';
import type { PaginatedResponse } from '@/types/api';
import type { AirportItem } from '@/types/reference';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search Flights | Passportly',
  description:
    'Search one-way and round-trip flights across airport timezones, filter by cabin or stops, and compare fares.',
};

async function lookupAirport(codeOrId: string): Promise<AirportItem | null> {
  const value = codeOrId.trim();
  if (!value) return null;
  try {
    const query = /^[A-Za-z0-9]{3}$/.test(value)
      ? { iataCode: value.toUpperCase(), limit: 1 }
      : { search: value, limit: 1 };
    const res = await serverApiFetch<PaginatedResponse<AirportItem>>('/airports', {
      query,
    });
    return res.data[0] ?? null;
  } catch {
    return null;
  }
}

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: Promise<FlightSearchParams>;
}) {
  const params = await searchParams;
  const query = readFlightSearch(params);
  const searched = Boolean(
    params.origin || params.destination || params.departureDate || params.returnDate,
  );
  const initialErrors = searched ? validateFlightSearch(query) : {};

  let results: FlightSearchResponse | null = null;
  let error: string | null = null;
  let originAirport: AirportItem | null = null;
  let destinationAirport: AirportItem | null = null;

  if (searched && Object.keys(initialErrors).length === 0) {
    const [searchRes, origRes, destRes] = await Promise.allSettled([
      serverApiFetch<FlightSearchResponse>('/flights/search', {
        query: flightSearchApiQuery(query),
      }),
      lookupAirport(query.origin),
      lookupAirport(query.destination),
    ]);

    if (searchRes.status === 'fulfilled') {
      results = searchRes.value;
    } else {
      error = getErrorMessage(
        searchRes.reason,
        'Flight search is temporarily unavailable. Please try again.',
      );
    }

    if (origRes.status === 'fulfilled') originAirport = origRes.value;
    if (destRes.status === 'fulfilled') destinationAirport = destRes.value;
  }

  return (
    <FlightSearchView
      query={query}
      results={results}
      error={error}
      initialErrors={initialErrors}
      searched={searched}
      originAirport={originAirport}
      destinationAirport={destinationAirport}
    />
  );
}
