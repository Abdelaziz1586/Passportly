import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { CreateModeratorForm } from '@/components/admin/moderators';
import { PageLoading } from '@/components/ui';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create Moderator — Admin',
  description: 'Create an airline or hotel moderator account bound to a single provider.',
};

export default function CreateModeratorPage() {
  return (
    <RequireAuth allowedRoles={[Role.ADMIN]}>
      <Suspense fallback={<PageLoading message="Loading moderator provisioning form..." />}>
        <CreateModeratorForm />
      </Suspense>
    </RequireAuth>
  );
}
