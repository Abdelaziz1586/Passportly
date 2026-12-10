'use client';

import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Alert, Badge, Button, ErrorBanner, Modal, Textarea, useToast } from '@/components/ui';
import { getRoleLabel } from '@/config/theme';
import { adminAccountsApi } from '@/lib/api/admin-accounts';
import { getErrorMessage } from '@/lib/api/client';
import { AdminAccountItem } from '@/types/admin-accounts';

export interface SuspendAccountModalProps {
  account: AdminAccountItem | null;
  onClose: () => void;
  onSuspended: (accountId: string) => void;
}

const MAX_REASON_LENGTH = 500;

export function SuspendAccountModal({
  account,
  onClose,
  onSuspended,
}: SuspendAccountModalProps) {
  const { toast } = useToast();
  const [reason, setReason] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (account) {
      setReason('');
      setErrorMessage(null);
    }
  }, [account]);

  if (!account) return null;

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmed = reason.trim();
    if (trimmed.length > MAX_REASON_LENGTH) {
      setErrorMessage(`Reason must not exceed ${MAX_REASON_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminAccountsApi.suspendAccount(account.id, trimmed || undefined);
      toast({
        variant: 'success',
        title: 'Account suspended',
        description: `${account.email} has been suspended (${res.sessionsRevoked} session${res.sessionsRevoked === 1 ? '' : 's'} revoked).`,
      });
      onSuspended(account.id);
      onClose();
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Could not suspend this account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(account)}
      onClose={handleClose}
      title="Confirm Account Suspension"
      description="Review the impact before suspending this user account."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg border border-border bg-surface-muted/60 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-text">
              {account.firstName} {account.lastName}
            </span>
            <Badge variant="primary">{getRoleLabel(account.role)}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-text-muted">{account.email}</p>
        </div>

        <Alert variant="warning" title="Immediate Session Revocation">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Suspending this account immediately revokes all active login sessions, blocks sign-in, notifies the user, and writes an audit log entry.
              {account.assignment
                ? ' Note: suspending a moderator does not hide their assigned airline or hotel from travelers.'
                : ''}
            </span>
          </div>
        </Alert>

        <ErrorBanner title="Suspension Failed" message={errorMessage} />

        <Textarea
          label="Suspension Reason (Optional)"
          placeholder="e.g., Violation of community guidelines or suspicious activity..."
          rows={3}
          maxLength={MAX_REASON_LENGTH}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          hint={`${reason.trim().length}/${MAX_REASON_LENGTH} characters (defaults to "Suspended by administrator" if blank)`}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={submitting}>
            Confirm Suspension
          </Button>
        </div>
      </form>
    </Modal>
  );
}
