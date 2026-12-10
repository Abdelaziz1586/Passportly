'use client';

import * as React from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, RefreshCw } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  ErrorBanner,
  Input,
  Modal,
  useToast,
} from '@/components/ui';
import { getRoleLabel } from '@/config/theme';
import {
  adminAccountsApi,
  generateStrongTemporaryPassword,
} from '@/lib/api/admin-accounts';
import { getErrorMessage } from '@/lib/api/client';
import { checkPasswordStrength } from '@/lib/validation';
import { AdminAccountItem } from '@/types/admin-accounts';

export interface ResetPasswordModalProps {
  account: AdminAccountItem | null;
  onClose: () => void;
  onResetComplete: (accountId: string) => void;
}

export function ResetPasswordModal({
  account,
  onClose,
  onResetComplete,
}: ResetPasswordModalProps) {
  const { toast } = useToast();

  const [temporaryPassword, setTemporaryPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (account) {
      setTemporaryPassword('');
      setShowPassword(false);
      setCopied(false);
      setConfirmOpen(false);
      setErrorMessage(null);
    }
  }, [account]);

  if (!account) return null;

  const strength = checkPasswordStrength(temporaryPassword);

  const handleGenerate = () => {
    const generated = generateStrongTemporaryPassword(14);
    setTemporaryPassword(generated);
    setShowPassword(true);
    setCopied(false);
    setErrorMessage(null);
  };

  const handleCopy = async () => {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        variant: 'info',
        title: 'Copy manually',
        description: 'Clipboard access was blocked; please copy the password from the input.',
      });
    }
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!strength.isValid) {
      setErrorMessage(
        'Temporary password must be 8–128 characters and include uppercase, lowercase, number, and special character.',
      );
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmReset = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      const res = await adminAccountsApi.resetUserPassword(account.id, temporaryPassword);
      toast({
        variant: 'success',
        title: 'Temporary password set',
        description: `${account.email} must change their password on next login (${res.sessionsRevoked} session${res.sessionsRevoked === 1 ? '' : 's'} revoked).`,
      });
      setConfirmOpen(false);
      onResetComplete(account.id);
      onClose();
    } catch (err) {
      setConfirmOpen(false);
      setErrorMessage(getErrorMessage(err, 'Could not reset password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        open={Boolean(account) && !confirmOpen}
        onClose={() => {
          if (!submitting) onClose();
        }}
        title="Admin Password Reset"
        description="Issue a temporary password and enforce a mandatory password update on next login."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleRequestSubmit} className="space-y-4">
          <div className="rounded-lg border border-border bg-surface-muted/60 p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-text">
                {account.firstName} {account.lastName}
              </span>
              <Badge variant="primary">{getRoleLabel(account.role)}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-text-muted">{account.email}</p>
          </div>

          <Alert variant="warning" title="Security Notice">
            Resetting this password revokes all active sessions for this user, sets{' '}
            <code className="font-mono text-xs">mustChangePassword = true</code>, sends an in-app notification, and logs an audit record.
          </Alert>

          <ErrorBanner title="Password Reset Error" message={errorMessage} />

          <div className="space-y-2">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Temporary Password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter or generate a strong temporary password"
                  value={temporaryPassword}
                  onChange={(e) => {
                    setTemporaryPassword(e.target.value);
                    setCopied(false);
                  }}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              {temporaryPassword && (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => void handleCopy()}
                  aria-label="Copy temporary password"
                >
                  {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={handleGenerate}>
                <RefreshCw className="h-3.5 w-3.5" />
                Generate Strong Password
              </Button>
              <span className="text-xs text-text-subtle">Share securely with the user</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-surface-muted/40 p-3 text-xs">
              <span className={strength.minLength ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.minLength ? '✓' : '•'} 8–128 characters
              </span>
              <span className={strength.hasUppercase ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasUppercase ? '✓' : '•'} Uppercase letter
              </span>
              <span className={strength.hasLowercase ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasLowercase ? '✓' : '•'} Lowercase letter
              </span>
              <span className={strength.hasDigit ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasDigit ? '✓' : '•'} Number
              </span>
              <span className={strength.hasSpecial ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasSpecial ? '✓' : '•'} Special character
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={!strength.isValid}>
              <KeyRound className="h-4 w-4" />
              Set Temporary Password
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!submitting) setConfirmOpen(false);
        }}
        onConfirm={handleConfirmReset}
        title="Confirm Password Reset"
        description={`Are you sure you want to reset the password for ${account.email}? All active sessions will be revoked immediately and the user will be forced to change their password upon signing in.`}
        confirmLabel="Confirm Reset Password"
        variant="danger"
        isLoading={submitting}
      />
    </>
  );
}
