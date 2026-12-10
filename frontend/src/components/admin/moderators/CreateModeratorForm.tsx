'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Plane,
  RefreshCw,
  Search,
  UserPlus,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  Input,
  Select,
  useToast,
} from '@/components/ui';
import {
  adminAccountsApi,
  generateStrongTemporaryPassword,
} from '@/lib/api/admin-accounts';
import { getErrorMessage } from '@/lib/api/client';
import { checkPasswordStrength } from '@/lib/validation';
import { ProviderType, Role } from '@/types/enums';
import {
  CreateModeratorResponse,
  KnownProviderOption,
} from '@/types/admin-accounts';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export function CreateModeratorForm() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const initialRoleParam = searchParams.get('role');
  const initialProviderId = searchParams.get('providerId') || '';

  const [role, setRole] = React.useState<Role.AIRLINE_MODERATOR | Role.HOTEL_MODERATOR>(
    initialRoleParam === Role.HOTEL_MODERATOR
      ? Role.HOTEL_MODERATOR
      : Role.AIRLINE_MODERATOR,
  );
  const [providerId, setProviderId] = React.useState(initialProviderId);
  const [email, setEmail] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [mustChangePassword, setMustChangePassword] = React.useState(true);

  const [knownProviders, setKnownProviders] = React.useState<KnownProviderOption[]>([]);
  const [loadingProviders, setLoadingProviders] = React.useState(true);
  const [verifyingProvider, setVerifyingProvider] = React.useState(false);
  const [verifiedProvider, setVerifiedProvider] = React.useState<{
    id: string;
    name: string;
    subtitle?: string;
    isActive?: boolean;
  } | null>(null);
  const [providerLookupError, setProviderLookupError] = React.useState<string | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [createdModerator, setCreatedModerator] =
    React.useState<CreateModeratorResponse | null>(null);

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingProviders(true);
      try {
        const list = await adminAccountsApi.discoverKnownProviders();
        if (active) setKnownProviders(list);
      } finally {
        if (active) setLoadingProviders(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const targetProviderType =
    role === Role.AIRLINE_MODERATOR ? ProviderType.AIRLINE : ProviderType.HOTEL;

  const filteredProviders = React.useMemo(
    () => knownProviders.filter((item) => item.providerType === targetProviderType),
    [knownProviders, targetProviderType],
  );

  const strength = checkPasswordStrength(password);

  const handleVerifyProvider = async () => {
    setProviderLookupError(null);
    setVerifiedProvider(null);
    const trimmed = providerId.trim();
    if (!OBJECT_ID_REGEX.test(trimmed)) {
      setProviderLookupError('Provider ID must be a valid 24-character MongoDB ObjectId.');
      return;
    }

    setVerifyingProvider(true);
    try {
      const info = await adminAccountsApi.lookupProvider(targetProviderType, trimmed);
      setVerifiedProvider(info);
    } catch (err) {
      setProviderLookupError(
        getErrorMessage(
          err,
          `Could not verify ${targetProviderType} ID (note deactivated hotels are hidden from public lookup).`,
        ),
      );
    } finally {
      setVerifyingProvider(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setCreatedModerator(null);

    if (!email.trim() || !firstName.trim() || !lastName.trim()) {
      setErrorMessage('Email, first name, and last name are required.');
      return;
    }
    if (!OBJECT_ID_REGEX.test(providerId.trim())) {
      setErrorMessage('Provider ID must be a valid 24-character MongoDB ObjectId.');
      return;
    }
    if (!strength.isValid) {
      setErrorMessage(
        'Password must be 8–128 characters with uppercase, lowercase, digit, and special character.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await adminAccountsApi.createModerator({
        email,
        password,
        firstName,
        lastName,
        phone: phone.trim() || undefined,
        role,
        providerId,
        mustChangePassword,
      });

      setCreatedModerator(created);
      toast({
        variant: 'success',
        title: 'Moderator account created',
        description: `${created.email} is now assigned to ${created.assignment.providerName}.`,
      });
      setEmail('');
      setFirstName('');
      setLastName('');
      setPhone('');
      setPassword('');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Could not create moderator account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Admin Console
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <Link href="/admin/accounts" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Accounts
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <span className="text-xs font-medium text-text-muted">Create Moderator</span>
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Create Provider Moderator</h1>
          <p className="text-sm text-text-muted">
            Provision an Airline Moderator or Hotel Moderator account strictly scoped to a single provider.
          </p>
        </div>

        <Link href="/admin/accounts">
          <Button variant="outline" size="md">
            <ArrowLeft className="h-4 w-4" />
            Back to Accounts
          </Button>
        </Link>
      </div>

      {createdModerator && (
        <Alert variant="success" title="Moderator Provisioned Successfully">
          <div className="space-y-2">
            <p>
              Created <span className="font-semibold">{createdModerator.email}</span> as{' '}
              <span className="font-semibold">{createdModerator.role}</span> assigned to{' '}
              <span className="font-semibold">{createdModerator.assignment.providerName}</span>.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/accounts" className="font-semibold underline underline-offset-2">
                View in Accounts Management
              </Link>
              <Link href="/admin/providers" className="font-semibold underline underline-offset-2">
                Manage Providers
              </Link>
            </div>
          </div>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Moderator Account & Assignment</CardTitle>
          <CardDescription>
            Moderator accounts are created as pre-verified ACTIVE accounts and bound to one Airline or Hotel via ModeratorAssignment.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <ErrorBanner title="Could Not Create Moderator" message={errorMessage} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Moderator Role"
              required
              value={role}
              onChange={(e) => {
                const nextRole = e.target.value as Role.AIRLINE_MODERATOR | Role.HOTEL_MODERATOR;
                if (nextRole !== role) {
                  setProviderId('');
                }
                setRole(nextRole);
                setVerifiedProvider(null);
                setProviderLookupError(null);
              }}
              options={[
                { value: Role.AIRLINE_MODERATOR, label: 'Airline Moderator (AIRLINE_MODERATOR)' },
                { value: Role.HOTEL_MODERATOR, label: 'Hotel Moderator (HOTEL_MODERATOR)' },
              ]}
            />

            <Input
              label="Email Address"
              type="email"
              required
              placeholder="moderator@provider.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {targetProviderType === ProviderType.AIRLINE ? (
                  <Plane className="h-4 w-4 text-primary" />
                ) : (
                  <Building2 className="h-4 w-4 text-primary" />
                )}
                <span className="text-sm font-semibold text-text">
                  Assigned {targetProviderType === ProviderType.AIRLINE ? 'Airline' : 'Hotel'}
                </span>
              </div>
              <Link
                href="/admin/providers"
                className="text-xs font-semibold text-primary hover:underline underline-offset-2"
              >
                Browse / Search Providers
              </Link>
            </div>

            {!loadingProviders && filteredProviders.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-text-muted">
                  Quick-select discovered {targetProviderType === ProviderType.AIRLINE ? 'airlines' : 'hotels'}:
                </p>
                <div className="flex flex-wrap gap-2">
                  {filteredProviders.map((prov) => {
                    const selected = providerId.trim() === prov.providerId;
                    return (
                      <button
                        key={prov.providerId}
                        type="button"
                        onClick={() => {
                          setProviderId(prov.providerId);
                          setVerifiedProvider({
                            id: prov.providerId,
                            name: prov.providerName,
                            isActive: prov.isActive,
                          });
                          setProviderLookupError(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'border-primary bg-primary-soft text-primary'
                            : 'border-border bg-surface text-text-muted hover:text-text'
                        }`}
                      >
                        <span>{prov.providerName}</span>
                        {prov.isActive === false && <Badge variant="danger">Inactive</Badge>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label={`${targetProviderType === ProviderType.AIRLINE ? 'Airline' : 'Hotel'} ObjectId`}
                  required
                  placeholder="24-character MongoDB ObjectId"
                  value={providerId}
                  onChange={(e) => {
                    setProviderId(e.target.value);
                    setVerifiedProvider(null);
                    setProviderLookupError(null);
                  }}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="md"
                isLoading={verifyingProvider}
                onClick={() => void handleVerifyProvider()}
              >
                <Search className="h-4 w-4" />
                Verify Provider
              </Button>
            </div>

            {providerLookupError && (
              <p className="text-xs font-medium text-warning">{providerLookupError}</p>
            )}

            {verifiedProvider && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-success-border bg-success-soft px-3 py-2 text-xs text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-semibold">{verifiedProvider.name}</span>
                {verifiedProvider.subtitle && <span>• {verifiedProvider.subtitle}</span>}
                {verifiedProvider.isActive !== undefined && (
                  <Badge variant={verifiedProvider.isActive ? 'success' : 'danger'}>
                    {verifiedProvider.isActive ? 'Active' : 'Deactivated'}
                  </Badge>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="First Name"
              required
              placeholder="e.g., EgyptAir"
              maxLength={100}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <Input
              label="Last Name"
              required
              placeholder="e.g., Moderator"
              maxLength={100}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
            <Input
              label="Phone (Optional)"
              placeholder="+201001234567"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Initial Password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Strong password (min 8 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  setPassword(generateStrongTemporaryPassword(14));
                  setShowPassword(true);
                }}
              >
                <RefreshCw className="h-4 w-4" />
                Generate
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-surface-muted/40 p-3 text-xs sm:grid-cols-5">
              <span className={strength.minLength ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.minLength ? '✓' : '•'} 8–128 chars
              </span>
              <span className={strength.hasUppercase ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasUppercase ? '✓' : '•'} Uppercase
              </span>
              <span className={strength.hasLowercase ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasLowercase ? '✓' : '•'} Lowercase
              </span>
              <span className={strength.hasDigit ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasDigit ? '✓' : '•'} Number
              </span>
              <span className={strength.hasSpecial ? 'font-medium text-success' : 'text-text-muted'}>
                {strength.hasSpecial ? '✓' : '•'} Symbol
              </span>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-text cursor-pointer">
            <input
              type="checkbox"
              checked={mustChangePassword}
              onChange={(e) => setMustChangePassword(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>Require moderator to change password upon first login</span>
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <Link href="/admin/accounts">
              <Button type="button" variant="outline" disabled={submitting}>
                Cancel
              </Button>
            </Link>
            <Button type="submit" variant="primary" isLoading={submitting}>
              <UserPlus className="h-4 w-4" />
              Create Moderator
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
