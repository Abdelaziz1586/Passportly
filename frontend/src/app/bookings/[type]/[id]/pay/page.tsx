import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { BookingPaymentWorkspace } from '@/components/payments/BookingPaymentWorkspace';
import { BookingType, Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Policies & Payment',
  description:
    'Review and accept booking policies, then complete payment securely via Stripe Elements.',
};

interface PayPageProps {
  params: Promise<{ type: string; id: string }>;
}

export default async function BookingPayPage({ params }: PayPageProps) {
  const { type, id } = await params;
  const normalizedType = type.toLowerCase();

  if (normalizedType !== BookingType.FLIGHT && normalizedType !== BookingType.HOTEL) {
    notFound();
  }

  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <BookingPaymentWorkspace
        bookingType={normalizedType as BookingType}
        bookingId={id}
      />
    </RequireAuth>
  );
}
