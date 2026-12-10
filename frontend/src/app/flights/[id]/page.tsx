import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FlightDetailView } from '@/components/flights/FlightDetailView';
import { ErrorBanner } from '@/components/ui';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import type { FlightDetailsResponse } from '@/lib/api/flight-details';
import { serverApiFetch } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Flight Details | Passportly',
  description: 'Inspect flight schedule, airport timezones, cabin availability, and airline policies.',
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

const first = (val: SearchParamsRecord[string]) =>
  Array.isArray(val) ? (val[0] ?? '') : (val ?? '');

function parsePositiveInt(raw: string, fallback: number, min: number): number {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num) || num < min) return fallback;
  return Math.min(9, num);
}

export default async function FlightDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  const sp = await searchParams;
  const context = {
    cabin: first(sp.cabin).trim().toUpperCase() || undefined,
    adults: parsePositiveInt(first(sp.adults), 1, 1),
    children: parsePositiveInt(first(sp.children), 0, 0),
    infants: parsePositiveInt(first(sp.infants), 0, 0),
    returnFlightId: /^[a-f\d]{24}$/i.test(first(sp.returnFlightId).trim())
      ? first(sp.returnFlightId).trim()
      : undefined,
    returnCabin: first(sp.returnCabin).trim().toUpperCase() || undefined,
  };

  let flight: FlightDetailsResponse;
  try {
    flight = await serverApiFetch<FlightDetailsResponse>(`/flights/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      notFound();
    }
    return (
      <div className="space-y-4">
        <ErrorBanner
          title="Flight details unavailable"
          message={getErrorMessage(error, 'Unable to load flight details. Please try again.')}
        />
        <Link href="/flights" className="text-sm font-medium text-primary hover:underline">
          Back to flight search
        </Link>
      </div>
    );
  }

  return <FlightDetailView flight={flight} context={context} />;
}
