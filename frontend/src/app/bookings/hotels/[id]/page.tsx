import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { HotelBookingDetailWorkspace } from '@/components/bookings/hotels/HotelBookingDetailWorkspace';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hotel Reservation Details',
  description: 'Review your hotel rooms, stored policy snapshot, cancellation preview, refund status, and review link.',
};

interface HotelBookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function HotelBookingDetailPage({ params }: HotelBookingDetailPageProps) {
  const { id } = await params;
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER, Role.ADMIN, Role.HOTEL_MODERATOR]}>
      <HotelBookingDetailWorkspace bookingId={id} />
    </RequireAuth>
  );
}
