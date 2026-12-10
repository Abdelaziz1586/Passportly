import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { AccountsWorkspace } from '@/components/admin/accounts';
import { PageLoading } from '@/components/ui';
import { adminAccountsServerApi } from '@/lib/api/admin-accounts-server';
import { PaginatedAccountsResponse } from '@/types/admin-accounts';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Accounts Management — Admin',
  description: 'Inspect platform user and moderator accounts, suspend or reactivate access, and trigger password resets.',
};

export default async function AdminAccountsPage() {
  let initialData: PaginatedAccountsResponse | null = null;
  try {
    initialData = await adminAccountsServerApi.listAccounts({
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
      <Suspense fallback={<PageLoading message="Loading platform accounts..." />}>
        <AccountsWorkspace initialData={initialData} />
      </Suspense>
    </RequireAuth>
  );
}
