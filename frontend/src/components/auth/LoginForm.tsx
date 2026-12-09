'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { LogIn } from 'lucide-react';
import { AuthCardShell } from '@/components/layout/AuthCardShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { Alert, Button, ErrorBanner, Input, useToast } from '@/components/ui';
import { getDefaultHomeForRole } from '@/config/navigation';
import { authApi } from '@/lib/api/auth';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { getSafeRedirectPath } from '@/lib/validation';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isLockoutOrStatusError, setIsLockoutOrStatusError] = React.useState(false);

  const registered = searchParams.get('registered') === '1';
  const reset = searchParams.get('reset') === '1';
  const verified = searchParams.get('verified') === '1';
  const deactivated = searchParams.get('deactivated') === '1';
  const redirectParam = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLockoutOrStatusError(false);

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
      });

      const me = await refreshSession();
      toast({
        variant: 'success',
        title: `Welcome back, ${result.user.firstName}`,
        description: result.message || 'Signed in successfully.',
      });

      if (result.mustChangePassword || me?.mustChangePassword) {
        router.push('/profile?tab=security&forcePasswordChange=1');
        return;
      }

      const fallback = getDefaultHomeForRole(me?.role ?? result.user.role);
      router.push(getSafeRedirectPath(redirectParam, fallback));
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 403) {
        setIsLockoutOrStatusError(true);
      }
      setErrorMessage(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardShell
      title="Welcome back to Passportly"
      subtitle="Sign in with your account credentials to manage trips and bookings."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Create traveler account
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {registered && (
          <Alert variant="success" title="Account created">
            Your traveler account is ready. Please sign in below.
          </Alert>
        )}
        {verified && (
          <Alert variant="success" title="Email verified">
            Your email address has been verified. You can sign in now.
          </Alert>
        )}
        {reset && (
          <Alert variant="success" title="Password updated">
            Your password has been reset. Please sign in with your new password.
          </Alert>
        )}
        {deactivated && (
          <Alert variant="info" title="Account deactivated">
            Your account has been deactivated and your active session has been signed out.
          </Alert>
        )}

        <ErrorBanner
          title={
            isLockoutOrStatusError
              ? 'Account Temporarily Locked or Inactive'
              : 'Unable to Sign In'
          }
          message={errorMessage}
        />

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="traveler@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="space-y-1.5">
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            <LogIn className="h-4 w-4" />
            Sign In
          </Button>
        </form>
      </div>
    </AuthCardShell>
  );
}
