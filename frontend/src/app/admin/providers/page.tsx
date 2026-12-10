import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ProvidersManagementWorkspace } from '@/components/admin/providers';
import { PageLoading } from '@/components/ui';
import { adminProvidersServerApi } from '@/lib/api/admin-providers-server';
import { DiscoveredProviderItem } from '@/types/admin-providers';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Provider Management — Admin',
  description: 'Deactivate or reactivate airline and hotel providers while preserving confirmed bookings.',
};

export default async function AdminProvidersPage() {
  let initialProviders: DiscoveredProviderItem[] | null = null;
  try {
    initialProviders = await adminProvidersServerApi.discoverProviders();
  } catch {
    initialProviders = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.ADMIN]}>
      <Suspense fallback={<PageLoading message="Loading provider management..." />}>
        <ProvidersManagementWorkspace initialProviders={initialProviders} />
      </Suspense>
    </RequireAuth>
  );
}
