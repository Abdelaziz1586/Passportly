import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AirlineProfileEditor } from '@/components/moderator/airline/profile/AirlineProfileEditor';
import { Alert, ErrorBanner } from '@/components/ui';
import type { ManagedAirlineProfile } from '@/lib/api/airline-profile';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { serverApiFetch } from '@/lib/api/server';
import type { AuthMeResponse } from '@/types/auth';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Airline Profile & Policies | Passportly',
  description: 'Manage your assigned airline profile, baggage allowances, and cancellation policy.',
};

export default async function AirlineModeratorProfilePage() {
  let user: AuthMeResponse;
  try {
    user = await serverApiFetch<AuthMeResponse>('/auth/me', {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401) {
      redirect('/login?redirect=%2Fmoderator%2Fairline');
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
        Sign in with your assigned airline moderator account to manage this airline.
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
        Ask an administrator to assign an airline to your moderator account before using this
        portal.
      </Alert>
    );
  }

  let airline: ManagedAirlineProfile;
  try {
    airline = await serverApiFetch<ManagedAirlineProfile>(
      `/airlines/${user.assignedProviderId}`,
      { withAuthCookies: true },
    );
  } catch (error) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          title="Airline unavailable"
          message={getErrorMessage(
            error,
            'Unable to load your assigned airline. Please try again.',
          )}
        />
        <Link href="/moderator/airline" className="text-sm font-medium text-primary hover:underline">
          Retry
        </Link>
      </div>
    );
  }

  return <AirlineProfileEditor initialAirline={airline} />;
}
