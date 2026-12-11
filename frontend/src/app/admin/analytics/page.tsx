import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AdminAnalyticsWorkspace } from '@/components/admin/analytics/AdminAnalyticsWorkspace';
import { serverApiFetch } from '@/lib/api/server';
import type { AdminAnalyticsResponse } from '@/types/admin-analytics';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Analytics',
  description:
    'Platform-wide revenue, booking volume, user growth, and provider analytics for Passportly administrators.',
};

export default async function AdminAnalyticsPage() {
  let initialData: AdminAnalyticsResponse | null = null;
  try {
    initialData = await serverApiFetch<AdminAnalyticsResponse>('/admin/analytics', {
      query: { days: 30 },
      withAuthCookies: true,
    });
  } catch {
    initialData = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.ADMIN]}>
      <AdminAnalyticsWorkspace initialData={initialData} />
    </RequireAuth>
  );
}
