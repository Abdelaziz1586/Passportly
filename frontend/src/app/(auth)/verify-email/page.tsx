import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyEmailView } from '@/components/auth/VerifyEmailView';
import { PageLoading } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verify Email',
  description: 'Verify your email address for your Passportly account.',
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<PageLoading message="Loading verification..." />}>
      <VerifyEmailView />
    </Suspense>
  );
}
