import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';
import { PageLoading } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Set a new password using your Passportly password reset token.',
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<PageLoading message="Loading password reset..." />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
