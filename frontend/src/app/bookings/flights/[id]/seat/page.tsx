import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { SeatMapWorkspace } from '@/components/bookings/flights/SeatMapWorkspace';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Select Flight Seats',
  description: 'Choose or change seats on the interactive cabin seat map for your flight booking.',
};

interface SeatMapPageProps {
  params: Promise<{ id: string }>;
}

export default async function FlightSeatMapPage({ params }: SeatMapPageProps) {
  const { id } = await params;
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <SeatMapWorkspace bookingId={id} />
    </RequireAuth>
  );
}
