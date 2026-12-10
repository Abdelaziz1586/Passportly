'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowDownUp,
  ClipboardList,
  Eye,
  RefreshCw,
  Search,
} from 'lucide-react';
import { AuditLogDetailsModal } from '@/components/admin/audit-logs/AuditLogDetailsModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Pagination,
  Select,
  SkeletonCard,
} from '@/components/ui';
import {
  adminModerationApi,
  formatAuditActorDisplay,
  formatModerationDateTime,
  getAuditActionVariant,
} from '@/lib/api/admin-moderation';
import { getErrorMessage } from '@/lib/api/client';
import {
  AuditLogItem,
  AuditLogSortBy,
  PaginatedAuditLogsResponse,
} from '@/types/admin-moderation';

export interface AuditLogsWorkspaceProps {
  initialData?: PaginatedAuditLogsResponse | null;
}

const KNOWN_ACTIONS = [
  'MODERATOR_CREATED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_REACTIVATED',
  'ADMIN_PASSWORD_RESET',
  'PROVIDER_DEACTIVATED',
  'PROVIDER_REACTIVATED',
  'REPORT_RESOLVED',
  'CONTENT_DELETED',
  'HOTEL_CREATED',
  'HOTEL_UPDATED',
  'HOTEL_POLICIES_UPDATED',
  'ROOM_CREATED',
  'ROOM_UPDATED',
  'ROOM_DELETED',
  'ROOM_DEACTIVATED',
  'REVIEW_REPLIED',
];

const KNOWN_TARGET_TYPES = [
  'User',
  'Airline',
  'Hotel',
  'Report',
  'BlogPost',
  'Comment',
  'Itinerary',
  'Review',
  'Room',
];

const CUSTOM_FILTER_VALUE = '__custom__';
const PAGE_LIMIT = 20;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const SORT_OPTIONS: { value: AuditLogSortBy; label: string }[] = [
  { value: 'createdAt', label: 'Timestamp' },
  { value: 'action', label: 'Action' },
  { value: 'targetType', label: 'Target Type' },
];

export function AuditLogsWorkspace({ initialData }: AuditLogsWorkspaceProps) {
  const [actionSelect, setActionSelect] = React.useState('');
  const [customAction, setCustomAction] = React.useState('');
  const [targetTypeSelect, setTargetTypeSelect] = React.useState('');
  const [customTargetType, setCustomTargetType] = React.useState('');
  const [actorInput, setActorInput] = React.useState('');
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [sortBy, setSortBy] = React.useState<AuditLogSortBy>('createdAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState<number>(initialData?.page ?? 1);

  const [data, setData] = React.useState<PaginatedAuditLogsResponse>(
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
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [selectedLog, setSelectedLog] = React.useState<AuditLogItem | null>(null);

  const resolveEffectiveAction = (sel: string, custom: string): string =>
    sel === CUSTOM_FILTER_VALUE ? custom.trim() : sel.trim();

  const resolveEffectiveTargetType = (sel: string, custom: string): string =>
    sel === CUSTOM_FILTER_VALUE ? custom.trim() : sel.trim();

  const loadAuditLogs = React.useCallback(
    async (params: {
      action: string;
      targetType: string;
      actor: string;
      fromDate: string;
      toDate: string;
      page: number;
      sortBy: AuditLogSortBy;
      sortOrder: 'asc' | 'desc';
    }) => {
      setValidationError(null);
      const trimmedActor = params.actor.trim();
      if (trimmedActor && !OBJECT_ID_REGEX.test(trimmedActor)) {
        setValidationError('Actor ID must be a valid 24-character MongoDB ObjectId.');
        return;
      }
      if (params.fromDate && params.toDate && params.fromDate > params.toDate) {
        setValidationError('From date must be before or equal to To date.');
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await adminModerationApi.listAuditLogs({
          action: params.action || undefined,
          targetType: params.targetType || undefined,
          actor: trimmedActor || undefined,
          fromDate: params.fromDate || undefined,
          toDate: params.toDate || undefined,
          page: params.page,
          limit: PAGE_LIMIT,
          sortBy: params.sortBy,
          sortOrder: params.sortOrder,
        });
        setData(res);
        setPage(res.page);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load administrative audit logs.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!initialData) {
      void loadAuditLogs({
        action: '',
        targetType: '',
        actor: '',
        fromDate: '',
        toDate: '',
        page: 1,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
    }
  }, [initialData, loadAuditLogs]);

  const effectiveAction = resolveEffectiveAction(actionSelect, customAction);
  const effectiveTargetType = resolveEffectiveTargetType(targetTypeSelect, customTargetType);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    void loadAuditLogs({
      action: effectiveAction,
      targetType: effectiveTargetType,
      actor: actorInput,
      fromDate,
      toDate,
      page: 1,
      sortBy,
      sortOrder,
    });
  };

  const handleClear = () => {
    setActionSelect('');
    setCustomAction('');
    setTargetTypeSelect('');
    setCustomTargetType('');
    setActorInput('');
    setFromDate('');
    setToDate('');
    setSortBy('createdAt');
    setSortOrder('desc');
    void loadAuditLogs({
      action: '',
      targetType: '',
      actor: '',
      fromDate: '',
      toDate: '',
      page: 1,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  };

  const hasFilters = Boolean(
    effectiveAction || effectiveTargetType || actorInput.trim() || fromDate || toDate,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Admin Console
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <span className="text-xs font-medium text-text-muted">Audit Logs</span>
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Administrative Audit Logs</h1>
          <p className="text-sm text-text-muted">
            Filterable audit trail across account governance, provider status updates, moderation actions, and content deletions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={() =>
              void loadAuditLogs({
                action: effectiveAction,
                targetType: effectiveTargetType,
                actor: actorInput,
                fromDate,
                toDate,
                page,
                sortBy,
                sortOrder,
              })
            }
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/admin/reports">
            <Button type="button" variant="outline" size="md">
              Moderation Queue
            </Button>
          </Link>
        </div>
      </div>

      <Card className="space-y-4">
        <form onSubmit={handleApply} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-3">
              <Select
                label="Action"
                value={actionSelect}
                onChange={(e) => {
                  const val = e.target.value;
                  setActionSelect(val);
                  if (val !== CUSTOM_FILTER_VALUE) {
                    void loadAuditLogs({
                      action: val,
                      targetType: effectiveTargetType,
                      actor: actorInput,
                      fromDate,
                      toDate,
                      page: 1,
                      sortBy,
                      sortOrder,
                    });
                  }
                }}
                options={[
                  { value: '', label: 'All Actions' },
                  ...KNOWN_ACTIONS.map((a) => ({ value: a, label: a })),
                  { value: CUSTOM_FILTER_VALUE, label: 'Custom action name...' },
                ]}
              />
            </div>

            <div className="lg:col-span-2">
              <Select
                label="Target Type"
                value={targetTypeSelect}
                onChange={(e) => {
                  const val = e.target.value;
                  setTargetTypeSelect(val);
                  if (val !== CUSTOM_FILTER_VALUE) {
                    void loadAuditLogs({
                      action: effectiveAction,
                      targetType: val,
                      actor: actorInput,
                      fromDate,
                      toDate,
                      page: 1,
                      sortBy,
                      sortOrder,
                    });
                  }
                }}
                options={[
                  { value: '', label: 'All Targets' },
                  ...KNOWN_TARGET_TYPES.map((t) => ({ value: t, label: t })),
                  { value: CUSTOM_FILTER_VALUE, label: 'Custom target...' },
                ]}
              />
            </div>

            <div className="lg:col-span-2">
              <Input
                label="Actor ID (Optional)"
                placeholder="24-char ObjectId"
                value={actorInput}
                onChange={(e) => setActorInput(e.target.value)}
              />
            </div>

            <div className="lg:col-span-2">
              <Input
                label="From Date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            <div className="lg:col-span-2">
              <Input
                label="To Date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="lg:col-span-1">
              <Button type="submit" variant="primary" size="md" fullWidth aria-label="Apply audit log filters">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {(actionSelect === CUSTOM_FILTER_VALUE ||
            targetTypeSelect === CUSTOM_FILTER_VALUE) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {actionSelect === CUSTOM_FILTER_VALUE && (
                <Input
                  label="Custom Action Name"
                  placeholder="Exact action name (case-insensitive)"
                  maxLength={100}
                  value={customAction}
                  onChange={(e) => setCustomAction(e.target.value)}
                />
              )}
              {targetTypeSelect === CUSTOM_FILTER_VALUE && (
                <Input
                  label="Custom Target Type"
                  placeholder="Exact target type (case-insensitive)"
                  maxLength={100}
                  value={customTargetType}
                  onChange={(e) => setCustomTargetType(e.target.value)}
                />
              )}
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="w-44">
                <Select
                  label="Sort By"
                  value={sortBy}
                  onChange={(e) => {
                    const nextSort = e.target.value as AuditLogSortBy;
                    setSortBy(nextSort);
                    void loadAuditLogs({
                      action: effectiveAction,
                      targetType: effectiveTargetType,
                      actor: actorInput,
                      fromDate,
                      toDate,
                      page: 1,
                      sortBy: nextSort,
                      sortOrder,
                    });
                  }}
                  options={SORT_OPTIONS}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const nextOrder = sortOrder === 'desc' ? 'asc' : 'desc';
                  setSortOrder(nextOrder);
                  void loadAuditLogs({
                    action: effectiveAction,
                    targetType: effectiveTargetType,
                    actor: actorInput,
                    fromDate,
                    toDate,
                    page: 1,
                    sortBy,
                    sortOrder: nextOrder,
                  });
                }}
              >
                <ArrowDownUp className="h-4 w-4" />
                {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
              </Button>
            </div>

            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>
                Showing <span className="font-semibold text-text">{data.data.length}</span> of{' '}
                <span className="font-semibold text-text">{data.total}</span> logs
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="font-semibold text-primary hover:underline underline-offset-2 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        </form>

        <ErrorBanner title="Invalid Audit Filter" message={validationError} />
      </Card>

      <ErrorBanner
        title="Could Not Load Audit Logs"
        message={errorMessage}
        onRetry={() =>
          void loadAuditLogs({
            action: effectiveAction,
            targetType: effectiveTargetType,
            actor: actorInput,
            fromDate,
            toDate,
            page,
            sortBy,
            sortOrder,
          })
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : data.data.length === 0 ? (
        <EmptyState
          title="No audit logs found"
          description={
            hasFilters
              ? 'Try adjusting the action, target type, actor ID, or date filters.'
              : 'Administrative audit records will appear here once admin actions occur.'
          }
          icon={<ClipboardList className="h-6 w-6" />}
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={handleClear}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border bg-surface-muted/60 text-xs font-semibold text-text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">IP</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.map((log) => {
                  const actor = formatAuditActorDisplay(log.actor);
                  return (
                    <tr key={log.id} className="hover:bg-surface-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-text-muted">
                        {formatModerationDateTime(log.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant={getAuditActionVariant(log.action)}>{log.action}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-text">{log.targetType}</div>
                        {log.targetId && (
                          <div className="font-mono text-[11px] text-text-subtle">
                            {log.targetId}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-text">{actor.name}</div>
                        <div className="text-[11px] text-text-muted">
                          {actor.email || log.actorRole || '—'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-text-subtle">
                        {log.ipAddress || '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t border-border px-4 pb-4">
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPageChange={(nextPage) =>
                void loadAuditLogs({
                  action: effectiveAction,
                  targetType: effectiveTargetType,
                  actor: actorInput,
                  fromDate,
                  toDate,
                  page: nextPage,
                  sortBy,
                  sortOrder,
                })
              }
            />
          </div>
        </Card>
      )}

      <AuditLogDetailsModal log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}
