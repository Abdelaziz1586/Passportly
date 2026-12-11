'use client';

import * as React from 'react';
import { Building2, CheckCircle2, Mail, Save, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  Input,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { getAccountStatusVariant, getRoleLabel } from '@/config/theme';
import { useCountries } from '@/hooks/useReferenceData';
import { getErrorMessage, resolveAssetUrl } from '@/lib/api/client';
import { usersApi } from '@/lib/api/users';
import { isValidAvatarUrlInput } from '@/lib/validation';
import { UpdateProfilePayload, UserProfileResponse } from '@/types/auth';

export interface ProfileInfoFormProps {
  profile: UserProfileResponse;
  onUpdated: (next: UserProfileResponse) => void;
}

export function ProfileInfoForm({ profile, onUpdated }: ProfileInfoFormProps) {
  const { refreshSession } = useAuth();
  const { toast } = useToast();
  const { currencies } = useCountries();

  const [firstName, setFirstName] = React.useState(profile.firstName);
  const [lastName, setLastName] = React.useState(profile.lastName);
  const [phone, setPhone] = React.useState(profile.phone ?? '');
  const [avatarUrl, setAvatarUrl] = React.useState(profile.avatarUrl ?? '');
  const [bio, setBio] = React.useState(profile.bio ?? '');
  const [nationality, setNationality] = React.useState(profile.nationality ?? '');
  const [preferredCurrency, setPreferredCurrency] = React.useState(profile.preferredCurrency || 'USD');
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = React.useState(
    profile.emailNotificationsEnabled !== false,
  );

  const [saving, setSaving] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setFirstName(profile.firstName);
    setLastName(profile.lastName);
    setPhone(profile.phone ?? '');
    setAvatarUrl(profile.avatarUrl ?? '');
    setBio(profile.bio ?? '');
    setNationality(profile.nationality ?? '');
    setPreferredCurrency(profile.preferredCurrency || 'USD');
    setEmailNotificationsEnabled(profile.emailNotificationsEnabled !== false);
  }, [profile]);

  const avatarValid = isValidAvatarUrlInput(avatarUrl);
  const resolvedAvatar = avatarValid ? resolveAssetUrl(avatarUrl) : undefined;
  const initials = `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage('First name and last name cannot be empty.');
      return;
    }

    if (!avatarValid) {
      setErrorMessage('Avatar URL must be an http(s) URL, a /uploads/ path, or empty.');
      return;
    }

    const payload: UpdateProfilePayload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      avatarUrl: avatarUrl.trim(),
      bio: bio.trim(),
      nationality: nationality.trim().toUpperCase(),
      preferredCurrency: preferredCurrency.trim().toUpperCase(),
      emailNotificationsEnabled,
    };

    setSaving(true);
    try {
      const updated = await usersApi.updateMyProfile(payload);
      onUpdated(updated);
      await refreshSession();
      toast({
        variant: 'success',
        title: 'Profile updated',
        description: 'Your personal details have been saved.',
      });
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {resolvedAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedAvatar}
                alt={`${profile.firstName} ${profile.lastName}`}
                className="h-16 w-16 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary">
                {initials || <UserIcon className="h-6 w-6" />}
              </div>
            )}
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-text">
                {profile.firstName} {profile.lastName}
              </h2>
              <p className="flex items-center gap-1.5 text-sm text-text-muted">
                <Mail className="h-3.5 w-3.5" />
                <span>{profile.email}</span>
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="primary">{getRoleLabel(profile.role)}</Badge>
                <Badge variant={getAccountStatusVariant(profile.status)}>{profile.status}</Badge>
                {profile.isEmailVerified && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified Email
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {profile.lastLoginAt && (
            <div className="text-xs text-text-subtle">
              Last login:{' '}
              <span className="font-medium text-text">
                {new Date(profile.lastLoginAt).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {profile.moderatorAssignment && (
          <div className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-surface-muted p-3.5 text-sm">
            <Building2 className="h-4 w-4 shrink-0 text-primary" />
            <div>
              <span className="font-semibold text-text">Assigned Provider: </span>
              <span className="text-text-muted">
                {profile.moderatorAssignment.providerType.toUpperCase()} (ID:{' '}
                <code className="font-mono text-xs text-text">
                  {profile.moderatorAssignment.providerId ||
                    profile.moderatorAssignment.airlineId ||
                    profile.moderatorAssignment.hotelId}
                </code>
                )
              </span>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>
            Keep your contact info, bio, and default display currency up to date.
          </CardDescription>
        </CardHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <ErrorBanner title="Profile Update Error" message={errorMessage} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={100}
              required
            />
            <Input
              label="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={100}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Phone"
              type="tel"
              placeholder="+201001234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={30}
            />
            <Input
              label="Nationality"
              placeholder="EG"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              maxLength={64}
            />
            <Select
              label="Preferred currency"
              value={preferredCurrency}
              onChange={(e) => setPreferredCurrency(e.target.value)}
              options={currencies.map((code) => ({ value: code, label: code }))}
            />
          </div>

          <Input
            label="Avatar URL"
            placeholder="https://... or /uploads/..."
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            maxLength={500}
            error={
              !avatarValid
                ? 'Must be an http(s) URL, a /uploads/ path, or empty to clear'
                : undefined
            }
          />

          <Textarea
            label="Bio"
            placeholder="Tell fellow travelers about your favorite destinations..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={500}
            hint={`${bio.length}/500 characters`}
          />

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-bg p-3.5 text-sm">
            <input
              type="checkbox"
              checked={emailNotificationsEnabled}
              onChange={(e) => setEmailNotificationsEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary"
            />
            <span>
              <span className="block font-semibold text-text">Email Notifications</span>
              <span className="text-xs text-text-muted">
                Receive email alerts alongside in-app notifications for booking confirmations,
                cancellations, refunds, schedule changes, and account updates.
              </span>
            </span>
          </label>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" isLoading={saving}>
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
