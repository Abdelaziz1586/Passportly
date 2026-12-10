import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { NotificationsCenter } from '@/components/notifications';
import { PageLoading } from '@/components/ui';
import { notificationsServerApi } from '@/lib/api/notifications-server';
import { PaginatedNotificationsResponse } from '@/types/notifications';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Notifications',
  description:
    'View booking updates, payment receipts, flight alerts, and moderation notifications on Passportly.',
};

export default async function NotificationsPage() {
  let initialData: PaginatedNotificationsResponse | null = null;
  try {
    initialData = await notificationsServerApi.listMine({
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  } catch {
    initialData = null;
  }

  return (
    <RequireAuth>
      <Suspense fallback={<PageLoading message="Loading notifications..." />}>
        <NotificationsCenter initialData={initialData} />
      </Suspense>
    </RequireAuth>
  );
}
