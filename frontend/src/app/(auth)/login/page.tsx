import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { PageLoading } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your Passportly traveler, moderator, or administrator account.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading message="Loading sign in..." />}>
      <LoginForm />
    </Suspense>
  );
}
