import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { MyFlightBookingsList } from '@/components/bookings/flights/MyFlightBookingsList';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Flight Bookings',
  description: 'Manage your flight bookings, e-tickets, cancellations, and refunds.',
};

export default function MyFlightBookingsPage() {
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER, Role.ADMIN]}>
      <MyFlightBookingsList />
    </RequireAuth>
  );
}
