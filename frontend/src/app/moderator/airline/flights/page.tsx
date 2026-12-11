import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AirlineFlightsWorkspace } from '@/components/moderator/airline/flights/AirlineFlightsWorkspace';
import { Alert, ErrorBanner } from '@/components/ui';
import type { ManagedAirlineFlightsPage } from '@/lib/api/airline-flights';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { serverApiFetch } from '@/lib/api/server';
import type { AuthMeResponse } from '@/types/auth';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Manage Airline Flights | Passportly',
  description: 'Create, update, and cancel flights and manage cabin inventory.',
};

interface AirlineSummary {
  id: string;
  name: string;
  iataCode: string;
}

export default async function AirlineModeratorFlightsPage() {
  let user: AuthMeResponse;
  try {
    user = await serverApiFetch<AuthMeResponse>('/auth/me', {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      redirect('/login?redirect=%2Fmoderator%2Fairline%2Fflights');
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
        Sign in with your assigned airline moderator account to manage flights.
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
        Ask an administrator to assign an airline to your moderator account before managing
        flights.
      </Alert>
    );
  }

  const airlineId = user.assignedProviderId;

  const [airlineRes, flightsRes] = await Promise.allSettled([
    serverApiFetch<AirlineSummary>(`/airlines/${airlineId}`, { withAuthCookies: true }),
    serverApiFetch<ManagedAirlineFlightsPage>(`/airlines/${airlineId}/flights`, {
      withAuthCookies: true,
      query: { page: 1, limit: 10 },
    }),
  ]);

  const airline =
    airlineRes.status === 'fulfilled'
      ? airlineRes.value
      : { id: airlineId, name: 'Assigned Airline', iataCode: 'AL' };

  const initialPage = flightsRes.status === 'fulfilled' ? flightsRes.value : null;
  const initialError =
    flightsRes.status === 'rejected'
      ? getErrorMessage(flightsRes.reason, 'Unable to load airline flights.')
      : null;

  return (
    <AirlineFlightsWorkspace
      airlineId={airline.id}
      airlineName={airline.name}
      airlineIata={airline.iataCode}
      initialPage={initialPage}
      initialError={initialError}
    />
  );
}
