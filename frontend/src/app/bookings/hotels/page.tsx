import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { MyHotelBookingsList } from '@/components/bookings/hotels/MyHotelBookingsList';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Hotel Bookings',
  description: 'View your upcoming, past, and cancelled hotel reservations, refunds, and stay reviews.',
};

export default function MyHotelBookingsPage() {
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER, Role.ADMIN]}>
      <MyHotelBookingsList />
    </RequireAuth>
  );
}
