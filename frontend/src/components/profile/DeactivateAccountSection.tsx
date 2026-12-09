'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  Alert,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  ErrorBanner,
  useToast,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api/client';
import { usersApi } from '@/lib/api/users';
import { Role } from '@/types/enums';

export function DeactivateAccountSection({ role }: { role: Role }) {
  const router = useRouter();
  const { setUser } = useAuth();
  const { toast } = useToast();

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deactivating, setDeactivating] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const canSelfDeactivate = role === Role.REGISTERED_USER;

  const handleDeactivate = async () => {
    setErrorMessage(null);
    setDeactivating(true);
    try {
      await usersApi.deactivateMyAccount();
      setUser(null);
      setConfirmOpen(false);
      toast({
        variant: 'info',
        title: 'Account deactivated',
        description: 'Your account has been deactivated and your session has ended.',
      });
      router.push('/login?deactivated=1');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to deactivate account.'));
      setConfirmOpen(false);
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <Card className="border-danger-border">
      <CardHeader>
        <CardTitle className="text-danger">Deactivate Account</CardTitle>
        <CardDescription>
          Deactivating your account immediately revokes all active sessions and prevents future sign-ins.
        </CardDescription>
      </CardHeader>

      <div className="space-y-4">
        <ErrorBanner title="Deactivation Failed" message={errorMessage} />

        {!canSelfDeactivate ? (
          <Alert variant="info" title="Administrator / Moderator Account">
            Self-deactivation is available only for standard traveler accounts. Contact an administrator to update moderator or admin account status.
          </Alert>
        ) : (
          <>
            <Alert variant="warning" title="Please confirm before proceeding">
              Once deactivated, you will be signed out immediately and will no longer be able to access bookings, itineraries, or drafts with this account.
            </Alert>
            <div className="flex justify-end">
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Deactivate My Account
              </Button>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDeactivate}
        title="Deactivate your Passportly account?"
        description="This will deactivate your traveler account and revoke your active session immediately."
        confirmLabel="Yes, Deactivate Account"
        variant="danger"
        isLoading={deactivating}
      />
    </Card>
  );
}
