import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { FlightBookingsWorkspace } from '@/components/moderator/airline/bookings/FlightBookingsWorkspace';
import { Alert, ErrorBanner } from '@/components/ui';
import type {
  FlightBookingsListResponse,
  FlightHeaderContext,
} from '@/lib/api/airline-flight-bookings';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { serverApiFetch } from '@/lib/api/server';
import type { AuthMeResponse } from '@/types/auth';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Flight Bookings & Manifest | Passportly',
  description: 'View bookings and export the passenger manifest for a flight.',
};

export default async function AirlineFlightBookingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  let user: AuthMeResponse;
  try {
    user = await serverApiFetch<AuthMeResponse>('/auth/me', {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      redirect(`/login?redirect=${encodeURIComponent(`/moderator/airline/flights/${id}/bookings`)}`);
    }
    return (
      <ErrorBanner
        title="Session check failed"
        message={getErrorMessage(error, 'Unable to verify your session.')}
      />
    );
  }

  if (user.role !== Role.AIRLINE_MODERATOR) {
    return (
      <Alert variant="danger" title="Airline moderator access required">
        Sign in with your assigned airline moderator account to view flight bookings and export
        passenger manifests.
      </Alert>
    );
  }

  if (
    user.assignedProviderType !== 'airline' ||
    !user.assignedProviderId ||
    !/^[a-f\d]{24}$/i.test(user.assignedProviderId)
  ) {
    return (
      <Alert variant="warning" title="No airline assigned">
        Ask an administrator to assign an airline to your moderator account before continuing.
      </Alert>
    );
  }

  let flight: FlightHeaderContext;
  try {
    flight = await serverApiFetch<FlightHeaderContext>(`/flights/${id}`, {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      notFound();
    }
    return (
      <div className="space-y-4">
        <ErrorBanner
          title="Flight unavailable"
          message={getErrorMessage(error, 'Unable to load flight details.')}
        />
        <Link
          href="/moderator/airline/flights"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to airline flights
        </Link>
      </div>
    );
  }

  if (flight.airline.id !== user.assignedProviderId) {
    return (
      <Alert variant="danger" title="Access restricted">
        This flight belongs to another airline. You can only inspect bookings and manifests for your
        assigned airline.
      </Alert>
    );
  }

  let initialBookings: FlightBookingsListResponse | null = null;
  let initialError: string | null = null;
  try {
    initialBookings = await serverApiFetch<FlightBookingsListResponse>(
      `/flights/${id}/bookings`,
      {
        withAuthCookies: true,
        query: { page: 1, limit: 10 },
      },
    );
  } catch (error) {
    initialError = getErrorMessage(error, 'Unable to load flight bookings.');
  }

  return (
    <FlightBookingsWorkspace
      flight={flight}
      initialBookings={initialBookings}
      initialError={initialError}
    />
  );
}
