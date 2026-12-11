import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { HotelCheckoutWorkspace } from '@/components/bookings/hotels/HotelCheckoutWorkspace';
import { PageLoading } from '@/components/ui';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hotel Multi-Room Checkout',
  description:
    'Reserve one or more hotel rooms atomically with a 10-minute hold countdown and proceed to payment.',
};

export default function NewHotelBookingPage() {
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <Suspense fallback={<PageLoading message="Preparing hotel checkout..." />}>
        <HotelCheckoutWorkspace />
      </Suspense>
    </RequireAuth>
  );
}
