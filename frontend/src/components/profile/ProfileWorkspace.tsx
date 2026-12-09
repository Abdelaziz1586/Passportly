'use client';

import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { KeyRound, ShieldAlert, User as UserIcon } from 'lucide-react';
import { ChangePasswordForm } from '@/components/profile/ChangePasswordForm';
import { DeactivateAccountSection } from '@/components/profile/DeactivateAccountSection';
import { ProfileInfoForm } from '@/components/profile/ProfileInfoForm';
import { ErrorBanner, PageLoading } from '@/components/ui';
import { getErrorMessage } from '@/lib/api/client';
import { usersApi } from '@/lib/api/users';
import { UserProfileResponse } from '@/types/auth';

type ProfileTab = 'profile' | 'security' | 'account';

const TABS: {
  id: ProfileTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'profile', label: 'Profile', icon: UserIcon },
  { id: 'security', label: 'Security', icon: KeyRound },
  { id: 'account', label: 'Account', icon: ShieldAlert },
];

export function ProfileWorkspace() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const forcePasswordChange = searchParams.get('forcePasswordChange') === '1';

  const [activeTab, setActiveTab] = React.useState<ProfileTab>(
    initialTabParam === 'security' || initialTabParam === 'account'
      ? initialTabParam
      : forcePasswordChange
        ? 'security'
        : 'profile',
  );

  const [profile, setProfile] = React.useState<UserProfileResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadProfile = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await usersApi.getMyProfile();
      setProfile(data);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to load your profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  React.useEffect(() => {
    if (initialTabParam === 'security' || initialTabParam === 'account' || initialTabParam === 'profile') {
      setActiveTab(initialTabParam);
    } else if (forcePasswordChange) {
      setActiveTab('security');
    }
  }, [initialTabParam, forcePasswordChange]);

  if (loading) {
    return <PageLoading message="Loading your profile..." />;
  }

  if (errorMessage || !profile) {
    return (
      <div className="mx-auto max-w-3xl">
        <ErrorBanner
          title="Could Not Load Profile"
          message={errorMessage || 'Profile unavailable.'}
          onRetry={() => void loadProfile()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text sm:text-3xl">Account Settings</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage your profile details, security credentials, and account status.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-surface-muted text-text-muted hover:text-text'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'profile' && (
        <ProfileInfoForm profile={profile} onUpdated={(next) => setProfile(next)} />
      )}

      {activeTab === 'security' && (
        <ChangePasswordForm forceNotice={forcePasswordChange || profile.mustChangePassword} />
      )}

      {activeTab === 'account' && <DeactivateAccountSection role={profile.role} />}
    </div>
  );
}
