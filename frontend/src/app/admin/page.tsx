import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AdminDashboard } from '@/components/admin';
import { PageLoading } from '@/components/ui';
import { adminAccountsServerApi } from '@/lib/api/admin-accounts-server';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Console',
  description: 'Passportly administrative dashboard for accounts, providers, bookings, reports, and audit logs.',
};

export default async function AdminDashboardPage() {
  let initialSummary = null;
  try {
    initialSummary = await adminAccountsServerApi.getDashboardSummary();
  } catch {
    initialSummary = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.ADMIN]}>
      <Suspense fallback={<PageLoading message="Loading admin console..." />}>
        <AdminDashboard initialSummary={initialSummary} />
      </Suspense>
    </RequireAuth>
  );
}
