import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ChangeFlightWorkspace } from '@/components/bookings/flights/ChangeFlightWorkspace';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Change Flight',
  description: 'Search replacement flights on the same route, preview fare differences, and confirm flight changes.',
};

interface ChangeFlightPageProps {
  params: Promise<{ id: string }>;
}

export default async function ChangeFlightPage({ params }: ChangeFlightPageProps) {
  const { id } = await params;
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <ChangeFlightWorkspace bookingId={id} />
    </RequireAuth>
  );
}
