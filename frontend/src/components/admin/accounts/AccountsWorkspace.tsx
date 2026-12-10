'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowDownUp,
  Ban,
  Building2,
  CheckCircle2,
  KeyRound,
  Plane,
  RefreshCw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { ResetPasswordModal } from '@/components/admin/accounts/ResetPasswordModal';
import { SuspendAccountModal } from '@/components/admin/accounts/SuspendAccountModal';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Pagination,
  Select,
  SkeletonCard,
  useToast,
} from '@/components/ui';
import { getAccountStatusVariant, getRoleLabel } from '@/config/theme';
import { adminAccountsApi, formatAdminDateTime } from '@/lib/api/admin-accounts';
import { getErrorMessage } from '@/lib/api/client';
import { AccountStatus, ProviderType, Role } from '@/types/enums';
import {
  AccountSortBy,
  AdminAccountItem,
  PaginatedAccountsResponse,
} from '@/types/admin-accounts';

export interface AccountsWorkspaceProps {
  initialData?: PaginatedAccountsResponse | null;
}

const ROLE_OPTIONS: { value: '' | Role; label: string }[] = [
  { value: '', label: 'All Roles' },
  { value: Role.REGISTERED_USER, label: 'Traveler' },
  { value: Role.AIRLINE_MODERATOR, label: 'Airline Moderator' },
  { value: Role.HOTEL_MODERATOR, label: 'Hotel Moderator' },
  { value: Role.ADMIN, label: 'Administrator' },
];

const STATUS_OPTIONS: { value: '' | AccountStatus; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: AccountStatus.ACTIVE, label: 'Active' },
  { value: AccountStatus.SUSPENDED, label: 'Suspended' },
  { value: AccountStatus.DEACTIVATED, label: 'Deactivated' },
];

const SORT_OPTIONS: { value: AccountSortBy; label: string }[] = [
  { value: 'createdAt', label: 'Created Date' },
  { value: 'lastLoginAt', label: 'Last Login' },
  { value: 'email', label: 'Email' },
  { value: 'firstName', label: 'First Name' },
  { value: 'lastName', label: 'Last Name' },
  { value: 'role', label: 'Role' },
  { value: 'status', label: 'Status' },
];

const PAGE_LIMIT = 20;

export function AccountsWorkspace({ initialData }: AccountsWorkspaceProps) {
  const { user: currentAdmin } = useAuth();
  const { toast } = useToast();

  const [searchInput, setSearchInput] = React.useState('');
  const [appliedSearch, setAppliedSearch] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState<'' | Role>('');
  const [statusFilter, setStatusFilter] = React.useState<'' | AccountStatus>('');
  const [sortBy, setSortBy] = React.useState<AccountSortBy>('createdAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState<number>(initialData?.page ?? 1);

  const [data, setData] = React.useState<PaginatedAccountsResponse>(
    initialData ?? {
      data: [],
      total: 0,
      page: 1,
      limit: PAGE_LIMIT,
      totalPages: 0,
    },
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [suspendTarget, setSuspendTarget] = React.useState<AdminAccountItem | null>(null);
  const [reactivateTarget, setReactivateTarget] = React.useState<AdminAccountItem | null>(null);
  const [reactivating, setReactivating] = React.useState(false);
  const [resetTarget, setResetTarget] = React.useState<AdminAccountItem | null>(null);

  const loadAccounts = React.useCallback(
    async (
      nextSearch: string,
      nextRole: '' | Role,
      nextStatus: '' | AccountStatus,
      nextPage: number,
      nextSortBy: AccountSortBy,
      nextSortOrder: 'asc' | 'desc',
    ) => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await adminAccountsApi.listAccounts({
          search: nextSearch || undefined,
          role: nextRole || undefined,
          status: nextStatus || undefined,
          page: nextPage,
          limit: PAGE_LIMIT,
          sortBy: nextSortBy,
          sortOrder: nextSortOrder,
        });
        setData(res);
        setPage(res.page);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load platform accounts.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!initialData) {
      void loadAccounts('', '', '', 1, 'createdAt', 'desc');
    }
  }, [initialData, loadAccounts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setAppliedSearch(trimmed);
    void loadAccounts(trimmed, roleFilter, statusFilter, 1, sortBy, sortOrder);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setSortBy('createdAt');
    setSortOrder('desc');
    void loadAccounts('', '', '', 1, 'createdAt', 'desc');
  };

  const handleConfirmReactivate = async () => {
    if (!reactivateTarget) return;
    setReactivating(true);
    try {
      await adminAccountsApi.reactivateAccount(reactivateTarget.id);
      toast({
        variant: 'success',
        title: 'Account reactivated',
        description: `${reactivateTarget.email} is now ACTIVE and lockout flags have been cleared.`,
      });
      setReactivateTarget(null);
      const nextPage =
        statusFilter &&
        statusFilter !== AccountStatus.ACTIVE &&
        data.data.length === 1 &&
        page > 1
          ? page - 1
          : page;
      await loadAccounts(appliedSearch, roleFilter, statusFilter, nextPage, sortBy, sortOrder);
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Could not reactivate account',
        description: getErrorMessage(err),
      });
    } finally {
      setReactivating(false);
    }
  };

  const hasFilters = Boolean(appliedSearch || roleFilter || statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Admin Console
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <span className="text-xs font-medium text-text-muted">Accounts</span>
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Platform Accounts Management</h1>
          <p className="text-sm text-text-muted">
            Search travelers, moderators, and administrators; suspend or reactivate accounts; and issue temporary password resets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={() =>
              void loadAccounts(appliedSearch, roleFilter, statusFilter, page, sortBy, sortOrder)
            }
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/admin/moderators">
            <Button type="button" variant="primary" size="md">
              <UserPlus className="h-4 w-4" />
              Create Moderator
            </Button>
          </Link>
        </div>
      </div>

      <Card className="space-y-4">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <Input
              label="Search Name or Email"
              placeholder="e.g., traveler@example.com or Youssef"
              maxLength={100}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Role"
              value={roleFilter}
              onChange={(e) => {
                const nextRole = e.target.value as '' | Role;
                setRoleFilter(nextRole);
                void loadAccounts(appliedSearch, nextRole, statusFilter, 1, sortBy, sortOrder);
              }}
              options={ROLE_OPTIONS}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                const nextStatus = e.target.value as '' | AccountStatus;
                setStatusFilter(nextStatus);
                void loadAccounts(appliedSearch, roleFilter, nextStatus, 1, sortBy, sortOrder);
              }}
              options={STATUS_OPTIONS}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Sort By"
              value={sortBy}
              onChange={(e) => {
                const nextSort = e.target.value as AccountSortBy;
                setSortBy(nextSort);
                void loadAccounts(appliedSearch, roleFilter, statusFilter, 1, nextSort, sortOrder);
              }}
              options={SORT_OPTIONS}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-2">
            <Button type="submit" variant="primary" size="md" className="flex-1">
              <Search className="h-4 w-4" />
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              aria-label="Toggle sort order"
              onClick={() => {
                const nextOrder = sortOrder === 'desc' ? 'asc' : 'desc';
                setSortOrder(nextOrder);
                void loadAccounts(appliedSearch, roleFilter, statusFilter, 1, sortBy, nextOrder);
              }}
            >
              <ArrowDownUp className="h-4 w-4" />
            </Button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span>
            Showing <span className="font-semibold text-text">{data.data.length}</span> of{' '}
            <span className="font-semibold text-text">{data.total}</span> accounts
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="font-semibold text-primary hover:underline underline-offset-2 cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      </Card>

      <ErrorBanner
        title="Could Not Load Accounts"
        message={errorMessage}
        onRetry={() =>
          void loadAccounts(appliedSearch, roleFilter, statusFilter, page, sortBy, sortOrder)
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={3} />
          ))}
        </div>
      ) : data.data.length === 0 ? (
        <EmptyState
          title="No matching accounts found"
          description={
            hasFilters
              ? 'Try adjusting your search query, role filter, or account status.'
              : 'Platform accounts will appear here once registered.'
          }
          icon={<Users className="h-6 w-6" />}
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={handleClearFilters}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((account) => {
            const isSelf = currentAdmin?.id === account.id;
            const isSuspended = account.status === AccountStatus.SUSPENDED;
            const isActive = account.status === AccountStatus.ACTIVE;

            return (
              <Card key={account.id} className="space-y-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-text">
                        {account.firstName} {account.lastName}
                      </h2>
                      <Badge variant="primary">{getRoleLabel(account.role)}</Badge>
                      <Badge variant={getAccountStatusVariant(account.status)}>
                        {account.status}
                      </Badge>
                      {account.isEmailVerified ? (
                        <Badge variant="success">Verified</Badge>
                      ) : (
                        <Badge variant="warning">Unverified Email</Badge>
                      )}
                      {account.mustChangePassword && (
                        <Badge variant="warning">Must Change Password</Badge>
                      )}
                      {isSelf && <Badge variant="info">Your Account</Badge>}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                      <span className="font-mono">{account.email}</span>
                      {account.phone && <span>Phone: {account.phone}</span>}
                      <span>Last login: {formatAdminDateTime(account.lastLoginAt)}</span>
                      <span>Created: {formatAdminDateTime(account.createdAt)}</span>
                    </div>

                    {account.assignment && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs">
                        {account.assignment.providerType === ProviderType.AIRLINE ? (
                          <Plane className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <Building2 className="h-3.5 w-3.5 text-primary" />
                        )}
                        <span className="font-semibold text-text">
                          Assigned{' '}
                          {account.assignment.providerType === ProviderType.AIRLINE
                            ? 'Airline'
                            : 'Hotel'}
                          : {account.assignment.providerName || account.assignment.providerId}
                        </span>
                        <span className="font-mono text-text-subtle">
                          ({account.assignment.providerId})
                        </span>
                        {account.assignment.providerIsActive !== undefined && (
                          <Badge
                            variant={account.assignment.providerIsActive ? 'success' : 'danger'}
                          >
                            {account.assignment.providerIsActive
                              ? 'Provider Active'
                              : 'Provider Deactivated'}
                          </Badge>
                        )}
                      </div>
                    )}

                    {isSuspended && account.suspendedReason && (
                      <p className="rounded-lg border border-warning-border bg-warning-soft px-3 py-2 text-xs text-warning">
                        <span className="font-semibold">Suspension reason:</span>{' '}
                        {account.suspendedReason}
                        {account.suspendedAt
                          ? ` • Suspended ${formatAdminDateTime(account.suspendedAt)}`
                          : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link href={`/admin/bookings?userId=${encodeURIComponent(account.id)}`}>
                      <Button type="button" variant="outline" size="sm">
                        Bookings
                      </Button>
                    </Link>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSelf}
                      title={
                        isSelf
                          ? 'Use Profile Security settings to change your own password'
                          : 'Set a temporary password for this user'
                      }
                      onClick={() => setResetTarget(account)}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Reset Password
                    </Button>

                    {!isActive && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => setReactivateTarget(account)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Reactivate
                      </Button>
                    )}

                    {!isSuspended && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={isSelf}
                        title={
                          isSelf
                            ? 'Administrators cannot suspend their own account'
                            : 'Suspend account and revoke sessions'
                        }
                        onClick={() => setSuspendTarget(account)}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Suspend
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={(nextPage) =>
              void loadAccounts(appliedSearch, roleFilter, statusFilter, nextPage, sortBy, sortOrder)
            }
          />
        </div>
      )}

      <SuspendAccountModal
        account={suspendTarget}
        onClose={() => setSuspendTarget(null)}
        onSuspended={() => {
          const nextPage =
            statusFilter &&
            statusFilter !== AccountStatus.SUSPENDED &&
            data.data.length === 1 &&
            page > 1
              ? page - 1
              : page;
          void loadAccounts(appliedSearch, roleFilter, statusFilter, nextPage, sortBy, sortOrder);
        }}
      />

      <ResetPasswordModal
        account={resetTarget}
        onClose={() => setResetTarget(null)}
        onResetComplete={() =>
          void loadAccounts(appliedSearch, roleFilter, statusFilter, page, sortBy, sortOrder)
        }
      />

      <ConfirmDialog
        open={Boolean(reactivateTarget)}
        onClose={() => {
          if (!reactivating) setReactivateTarget(null);
        }}
        onConfirm={handleConfirmReactivate}
        title="Confirm Account Reactivation"
        description={`Restore ${reactivateTarget?.email ?? 'this account'} to ACTIVE status and clear any suspension or login-lockout flags?`}
        confirmLabel="Reactivate Account"
        variant="primary"
        isLoading={reactivating}
      />
    </div>
  );
}
