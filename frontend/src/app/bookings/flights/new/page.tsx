import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { FlightCheckoutWorkspace } from '@/components/bookings/flights/FlightCheckoutWorkspace';
import { PageLoading } from '@/components/ui';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Flight Booking Checkout',
  description:
    'Place an atomic 10-minute seat hold, enter passenger and baggage details, and proceed to payment.',
};

export default function NewFlightBookingPage() {
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <Suspense fallback={<PageLoading message="Preparing flight checkout..." />}>
        <FlightCheckoutWorkspace />
      </Suspense>
    </RequireAuth>
  );
}
