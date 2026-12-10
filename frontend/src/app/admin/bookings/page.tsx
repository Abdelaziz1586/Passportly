import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AdminBookingsWorkspace } from '@/components/admin/bookings';
import { PageLoading } from '@/components/ui';
import { adminBookingsServerApi } from '@/lib/api/admin-bookings-server';
import { PaginatedAdminBookingsResponse } from '@/types/admin-bookings';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Platform Bookings — Admin',
  description: 'Inspect platform-wide flight and hotel reservations across all users.',
};

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const sp = await searchParams;
  const userId = sp.userId && OBJECT_ID_REGEX.test(sp.userId.trim()) ? sp.userId.trim() : undefined;

  let initialData: PaginatedAdminBookingsResponse | null = null;
  try {
    initialData = await adminBookingsServerApi.listPlatformBookings({
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      userId,
    });
  } catch {
    initialData = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.ADMIN]}>
      <Suspense fallback={<PageLoading message="Loading platform bookings..." />}>
        <AdminBookingsWorkspace initialData={initialData} initialUserId={userId ?? ''} />
      </Suspense>
    </RequireAuth>
  );
}
