'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { CheckCircle2, MailCheck } from 'lucide-react';
import { AuthCardShell } from '@/components/layout/AuthCardShell';
import { Alert, Button, ErrorBanner, Input, PageLoading } from '@/components/ui';
import { authApi } from '@/lib/api/auth';
import { getErrorMessage } from '@/lib/api/client';

export function VerifyEmailView() {
  const searchParams = useSearchParams();
  const queryToken =
    searchParams.get('token') ?? searchParams.get('emailVerificationToken') ?? '';

  const [tokenInput, setTokenInput] = React.useState(queryToken);
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'success' | 'error'>(
    queryToken ? 'loading' : 'idle',
  );
  const [message, setMessage] = React.useState<string>('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const runVerification = React.useCallback(async (token: string) => {
    const clean = token.trim();
    if (!clean) {
      setErrorMessage('Please enter your email verification token.');
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage(null);
    try {
      const res = await authApi.verifyEmail(clean);
      setMessage(res.message || 'Your email address has been verified.');
      setStatus('success');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Invalid or expired verification token.'));
      setStatus('error');
    }
  }, []);

  React.useEffect(() => {
    if (queryToken) {
      setTokenInput(queryToken);
      void runVerification(queryToken);
    }
  }, [queryToken, runVerification]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerification(tokenInput);
  };

  return (
    <AuthCardShell
      title="Verify your email address"
      subtitle="Confirm your Passportly account email using the verification token."
      footer={
        <>
          Back to{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {status === 'loading' ? (
        <PageLoading message="Verifying your email address..." />
      ) : status === 'success' ? (
        <div className="space-y-5">
          <Alert variant="success" title="Email verified">
            {message}
          </Alert>
          <Link href="/login?verified=1" className="block">
            <Button variant="primary" size="lg" fullWidth>
              <CheckCircle2 className="h-4 w-4" />
              Continue to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <ErrorBanner title="Verification Failed" message={errorMessage} />

          <form onSubmit={handleManualSubmit} className="space-y-4">
            <Input
              label="Verification token"
              placeholder="Paste your email verification token"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              maxLength={256}
              required
            />
            <Button type="submit" variant="primary" size="lg" fullWidth>
              <MailCheck className="h-4 w-4" />
              Verify Email
            </Button>
          </form>
        </div>
      )}
    </AuthCardShell>
  );
}
