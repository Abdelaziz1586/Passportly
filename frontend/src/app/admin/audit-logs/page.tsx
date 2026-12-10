import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AuditLogsWorkspace } from '@/components/admin/audit-logs';
import { PageLoading } from '@/components/ui';
import { adminModerationServerApi } from '@/lib/api/admin-moderation-server';
import { PaginatedAuditLogsResponse } from '@/types/admin-moderation';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Audit Logs — Admin',
  description: 'Inspect immutable administrative audit logs filtered by action, target type, actor, and date range.',
};

export default async function AdminAuditLogsPage() {
  let initialData: PaginatedAuditLogsResponse | null = null;
  try {
    initialData = await adminModerationServerApi.listAuditLogs({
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
      <Suspense fallback={<PageLoading message="Loading audit logs..." />}>
        <AuditLogsWorkspace initialData={initialData} />
      </Suspense>
    </RequireAuth>
  );
}
