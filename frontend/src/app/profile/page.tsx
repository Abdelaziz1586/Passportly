import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ProfileWorkspace } from '@/components/profile/ProfileWorkspace';
import { PageLoading } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Account Settings',
  description: 'Manage your Passportly profile, password, and account preferences.',
};

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Suspense fallback={<PageLoading message="Loading profile settings..." />}>
        <ProfileWorkspace />
      </Suspense>
    </RequireAuth>
  );
}
