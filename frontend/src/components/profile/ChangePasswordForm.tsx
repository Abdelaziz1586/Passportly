'use client';

import * as React from 'react';
import { Check, Circle, KeyRound } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  Alert,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  Input,
  useToast,
} from '@/components/ui';
import { authApi } from '@/lib/api/auth';
import { getErrorMessage } from '@/lib/api/client';
import { checkPasswordStrength } from '@/lib/validation';

export function ChangePasswordForm({ forceNotice = false }: { forceNotice?: boolean }) {
  const { refreshSession } = useAuth();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [revokeOtherSessions, setRevokeOtherSessions] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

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

    if (!strength.isValid) {
      setErrorMessage(
        'New password must be 8–128 characters with uppercase, lowercase, number, and special character.',
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions,
      });
      await refreshSession();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast({
        variant: 'success',
        title: 'Password changed',
        description: res.message || 'Your password has been updated.',
      });
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to change password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change Password</CardTitle>
        <CardDescription>
          Update your password and optionally sign out all other active devices.
        </CardDescription>
      </CardHeader>

      <div className="space-y-4">
        {forceNotice && (
          <Alert variant="warning" title="Password update required">
            An administrator reset your password. Please set a new personal password now.
          </Alert>
        )}

        <ErrorBanner title="Password Update Failed" message={errorMessage} />

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <div className="space-y-2">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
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
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Passwords do not match'
                : undefined
            }
            required
          />

          <label className="flex items-center gap-2.5 text-sm text-text cursor-pointer">
            <input
              type="checkbox"
              checked={revokeOtherSessions}
              onChange={(e) => setRevokeOtherSessions(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Sign out all other active sessions</span>
          </label>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" isLoading={submitting}>
              <KeyRound className="h-4 w-4" />
              Update Password
            </Button>
          </div>
        </form>
      </div>
    </Card>
  );
}
