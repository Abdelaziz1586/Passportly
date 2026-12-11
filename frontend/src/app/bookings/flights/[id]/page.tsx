import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { FlightBookingDetailWorkspace } from '@/components/bookings/flights/FlightBookingDetailWorkspace';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Flight Booking Details',
  description: 'Inspect flight legs, printable e-ticket, cancellation refund preview, and refund status.',
};

interface FlightBookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function FlightBookingDetailPage({ params }: FlightBookingDetailPageProps) {
  const { id } = await params;
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER, Role.ADMIN, Role.AIRLINE_MODERATOR]}>
      <FlightBookingDetailWorkspace bookingId={id} />
    </RequireAuth>
  );
}
