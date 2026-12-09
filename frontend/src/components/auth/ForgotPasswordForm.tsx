'use client';

import Link from 'next/link';
import * as React from 'react';
import { Mail } from 'lucide-react';
import { AuthCardShell } from '@/components/layout/AuthCardShell';
import { Alert, Button, ErrorBanner, Input } from '@/components/ui';
import { authApi } from '@/lib/api/auth';
import { getErrorMessage } from '@/lib/api/client';

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedMessage, setSubmittedMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmittedMessage(null);

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword({ email: email.trim().toLowerCase() });
      setSubmittedMessage(
        res.message ||
          'If an account exists for that email address, a password reset link or token has been sent.',
      );
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to process password reset request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardShell
      title="Forgot your password?"
      subtitle="Enter your email address and we will send password reset instructions if an account exists."
      footer={
        <>
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Back to Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {submittedMessage && (
          <Alert variant="success" title="Request accepted">
            <p>{submittedMessage}</p>
            <Link
              href="/reset-password"
              className="mt-2 inline-block font-semibold underline underline-offset-2"
            >
              Already have your reset token? Reset password →
            </Link>
          </Alert>
        )}

        <ErrorBanner title="Request Error" message={errorMessage} />

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="traveler@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={255}
            required
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            <Mail className="h-4 w-4" />
            Send Reset Instructions
          </Button>
        </form>
      </div>
    </AuthCardShell>
  );
}
