import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AdminReportsWorkspace } from '@/components/admin/reports';
import { PageLoading } from '@/components/ui';
import { adminModerationServerApi } from '@/lib/api/admin-moderation-server';
import { PaginatedReportsResponse } from '@/types/admin-moderation';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Content Moderation Queue — Admin',
  description: 'Review reported content and dismiss, hide, or permanently delete violating items.',
};

export default async function AdminReportsPage() {
  let initialData: PaginatedReportsResponse | null = null;
  try {
    initialData = await adminModerationServerApi.listReports({
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  } catch {
    initialData = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.ADMIN]}>
      <Suspense fallback={<PageLoading message="Loading moderation queue..." />}>
        <AdminReportsWorkspace initialData={initialData} />
      </Suspense>
    </RequireAuth>
  );
}
