'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { Check, Circle, KeyRound } from 'lucide-react';
import { AuthCardShell } from '@/components/layout/AuthCardShell';
import { Button, ErrorBanner, Input, useToast } from '@/components/ui';
import { authApi } from '@/lib/api/auth';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { checkPasswordStrength } from '@/lib/validation';

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const initialToken =
    searchParams.get('token') ?? searchParams.get('passwordResetToken') ?? '';

  const [token, setToken] = React.useState(initialToken);
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | string[] | null>(null);

  React.useEffect(() => {
    if (initialToken) {
      setToken(initialToken);
    }
  }, [initialToken]);

  const strength = checkPasswordStrength(newPassword);

  const ruleItems = [
    { label: 'At least 8 characters', ok: strength.minLength },
    { label: 'Uppercase letter (A-Z)', ok: strength.hasUppercase },
    { label: 'Lowercase letter (a-z)', ok: strength.hasLowercase },
    { label: 'Number (0-9)', ok: strength.hasDigit },
    { label: 'Special character (!@#$...)', ok: strength.hasSpecial },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!token.trim()) {
      setErrorMessage('Password reset token is required.');
      return;
    }

    if (!strength.isValid) {
      setErrorMessage(
        'Password must be 8–128 characters with uppercase, lowercase, a number, and a special character.',
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.resetPassword({
        token: token.trim(),
        newPassword,
      });
      toast({
        variant: 'success',
        title: 'Password reset',
        description: res.message || 'Your password has been reset. Please sign in.',
      });
      router.push('/login?reset=1');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.messages);
      } else {
        setErrorMessage(getErrorMessage(err, 'Unable to reset password.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardShell
      title="Reset your password"
      subtitle="Enter your reset token and choose a new strong password."
      footer={
        <>
          Need a new reset token?{' '}
          <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
            Request password reset
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        <ErrorBanner title="Reset Failed" message={errorMessage} />

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Reset token"
            placeholder="Paste your password reset token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            maxLength={256}
            required
          />

          <div className="space-y-2">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              placeholder="Choose a strong new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <ul className="grid grid-cols-1 gap-1 rounded-lg border border-border bg-surface-muted p-3 text-xs sm:grid-cols-2">
              {ruleItems.map((rule) => (
                <li
                  key={rule.label}
                  className={`flex items-center gap-1.5 ${
                    rule.ok ? 'font-medium text-success' : 'text-text-subtle'
                  }`}
                >
                  {rule.ok ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Circle className="h-3 w-3 shrink-0" />
                  )}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Passwords do not match'
                : undefined
            }
            required
          />

          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={submitting}>
            <KeyRound className="h-4 w-4" />
            Reset Password
          </Button>
        </form>
      </div>
    </AuthCardShell>
  );
}
