'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowRight,
  BarChart3,
  Building2,
  ClipboardList,
  Flag,
  Plane,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserPlus,
  Users,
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
  SkeletonCard,
} from '@/components/ui';
import { getAccountStatusVariant, getReportStatusVariant, getRoleLabel } from '@/config/theme';
import { adminAccountsApi, formatAdminDateTime } from '@/lib/api/admin-accounts';
import { getErrorMessage } from '@/lib/api/client';
import { AdminDashboardSummary } from '@/types/admin-accounts';

export interface AdminDashboardProps {
  initialSummary?: AdminDashboardSummary | null;
}

const ADMIN_MODULES = [
  {
    title: 'Accounts Management',
    description: 'Search users, inspect moderator assignments, suspend/reactivate accounts, and reset passwords.',
    href: '/admin/accounts',
    icon: Users,
    cta: 'Manage Accounts',
  },
  {
    title: 'Create Moderator',
    description: 'Provision AIRLINE_MODERATOR or HOTEL_MODERATOR credentials bound to a single provider.',
    href: '/admin/moderators',
    icon: UserPlus,
    cta: 'Add Moderator',
  },
  {
    title: 'Provider Management',
    description: 'Deactivate or reactivate airlines and hotels while preserving existing confirmed bookings.',
    href: '/admin/providers',
    icon: Building2,
    cta: 'Manage Providers',
  },
  {
    title: 'Platform Bookings',
    description: 'Inspect flight and hotel reservations across all travelers with type, status, and date filters.',
    href: '/admin/bookings',
    icon: Ticket,
    cta: 'Inspect Bookings',
  },
  {
    title: 'Content Moderation',
    description: 'Review reported blog posts, comments, itineraries, and reviews; dismiss, hide, or delete.',
    href: '/admin/reports',
    icon: Flag,
    cta: 'Open Queue',
  },
  {
    title: 'Platform Analytics',
    description: 'Inspect booking volume trends, verified revenue & refunds by currency, and top providers.',
    href: '/admin/analytics',
    icon: BarChart3,
    cta: 'View Analytics',
  },
  {
    title: 'Audit Logs',
    description: 'Query immutable administrative actions, actors, targets, IP addresses, and change metadata.',
    href: '/admin/audit-logs',
    icon: ClipboardList,
    cta: 'View Audit Logs',
  },
];

export function AdminDashboard({ initialSummary }: AdminDashboardProps) {
  const [summary, setSummary] = React.useState<AdminDashboardSummary | null>(initialSummary ?? null);
  const [loading, setLoading] = React.useState(!initialSummary);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadSummary = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const next = await adminAccountsApi.getDashboardSummary();
      setSummary(next);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to load admin console metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!initialSummary) {
      void loadSummary();
    }
  }, [initialSummary, loadSummary]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-primary uppercase">
            <ShieldCheck className="h-4 w-4" />
            Platform Administration
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Passportly Admin Console</h1>
          <p className="text-sm text-text-muted">
            Centralized governance for platform accounts, provider availability, bookings, content moderation, and audit trails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={() => void loadSummary()}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Metrics
          </Button>
          <Link href="/admin/moderators">
            <Button type="button" variant="primary" size="md">
              <UserPlus className="h-4 w-4" />
              Create Moderator
            </Button>
          </Link>
        </div>
      </div>

      <ErrorBanner
        title="Could Not Load Admin Overview"
        message={errorMessage}
        onRetry={() => void loadSummary()}
      />

      {summary?.partialError && (
        <Alert variant="warning" title="Partial Metrics Loaded">
          {summary.partialError}
        </Alert>
      )}

      {loading && !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
              Total Accounts
            </p>
            <p className="mt-2 text-3xl font-bold text-text">{summary.totalAccounts}</p>
            <p className="mt-1 text-xs text-text-muted">
              {summary.moderatorsTotal} moderators • {summary.suspendedAccounts} suspended
            </p>
          </Card>

          <Card>
            <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
              Pending Reports
            </p>
            <p className="mt-2 text-3xl font-bold text-accent">{summary.pendingReportsTotal}</p>
            <p className="mt-1 text-xs text-text-muted">
              Awaiting moderation review
            </p>
          </Card>

          <Card>
            <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
              Platform Bookings
            </p>
            <p className="mt-2 text-3xl font-bold text-primary">{summary.totalBookings}</p>
            <p className="mt-1 text-xs text-text-muted">
              Flights and hotel reservations
            </p>
          </Card>

          <Card>
            <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
              Audit Log Entries
            </p>
            <p className="mt-2 text-3xl font-bold text-text">{summary.totalAuditLogs}</p>
            <p className="mt-1 text-xs text-text-muted">
              Recorded administrative events
            </p>
          </Card>
        </div>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-text">Administration Workspaces</h2>
          <p className="text-sm text-text-muted">
            Jump directly to any admin tool.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card key={mod.href} className="flex flex-col justify-between gap-4">
                <CardHeader className="mb-0">
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{mod.title}</CardTitle>
                  <CardDescription>{mod.description}</CardDescription>
                </CardHeader>
                <Link href={mod.href}>
                  <Button variant="outline" size="sm" fullWidth>
                    <span>{mod.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      {summary && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-text">Recent Accounts</h2>
              <Link
                href="/admin/accounts"
                className="text-xs font-semibold text-primary hover:underline underline-offset-2"
              >
                View all →
              </Link>
            </div>
            {summary.recentAccounts.length === 0 ? (
              <p className="text-sm text-text-muted">No accounts returned.</p>
            ) : (
              <div className="divide-y divide-border">
                {summary.recentAccounts.map((acc) => (
                  <div key={acc.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">
                        {acc.firstName} {acc.lastName}
                      </p>
                      <p className="truncate text-xs text-text-muted">{acc.email}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="neutral">{getRoleLabel(acc.role)}</Badge>
                      <Badge variant={getAccountStatusVariant(acc.status)}>{acc.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-text">Pending Moderation Queue</h2>
              <Link
                href="/admin/reports"
                className="text-xs font-semibold text-primary hover:underline underline-offset-2"
              >
                Review queue →
              </Link>
            </div>
            {summary.recentPendingReports.length === 0 ? (
              <p className="text-sm text-text-muted">No pending content reports right now.</p>
            ) : (
              <div className="divide-y divide-border">
                {summary.recentPendingReports.map((rep) => (
                  <div key={rep.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">{rep.reason}</p>
                      <p className="text-xs text-text-muted">
                        {rep.targetType} • {formatAdminDateTime(rep.createdAt)}
                      </p>
                    </div>
                    <Badge variant={getReportStatusVariant(rep.status)}>{rep.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {summary && summary.recentAuditLogs.length > 0 && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Plane className="h-4 w-4 text-primary" />
              <h2 className="text-base font-bold text-text">Recent Administrative Activity</h2>
            </div>
            <Link
              href="/admin/audit-logs"
              className="text-xs font-semibold text-primary hover:underline underline-offset-2"
            >
              Full audit log →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {summary.recentAuditLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{log.action}</Badge>
                  <span className="font-medium text-text">{log.targetType}</span>
                  {log.targetId && <span className="font-mono text-text-subtle">{log.targetId}</span>}
                </div>
                <span className="text-text-subtle">{formatAdminDateTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
