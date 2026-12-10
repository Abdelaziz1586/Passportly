'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowDownUp,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Flag,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { DirectDeleteContentModal } from '@/components/admin/reports/DirectDeleteContentModal';
import { ResolveReportModal } from '@/components/admin/reports/ResolveReportModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Pagination,
  Select,
  SkeletonCard,
} from '@/components/ui';
import { getReportStatusVariant } from '@/config/theme';
import {
  adminModerationApi,
  formatModerationDateTime,
  formatReportUserDisplay,
  getPublicContentHref,
  getTargetTypeLabel,
} from '@/lib/api/admin-moderation';
import { getErrorMessage } from '@/lib/api/client';
import { ReportStatus, ReportTargetType } from '@/types/enums';
import {
  AdminReportItem,
  PaginatedReportsResponse,
  ReportResolutionStatus,
  ReportSortBy,
} from '@/types/admin-moderation';

export interface AdminReportsWorkspaceProps {
  initialData?: PaginatedReportsResponse | null;
}

type StatusTab = 'ALL' | ReportStatus;

const STATUS_TABS: { id: StatusTab; label: string }[] = [
  { id: 'ALL', label: 'All Reports' },
  { id: ReportStatus.PENDING, label: 'Pending' },
  { id: ReportStatus.CONTENT_HIDDEN, label: 'Hidden' },
  { id: ReportStatus.CONTENT_DELETED, label: 'Deleted' },
  { id: ReportStatus.DISMISSED, label: 'Dismissed' },
];

const TARGET_TYPE_OPTIONS: { value: '' | ReportTargetType; label: string }[] = [
  { value: '', label: 'All Content Types' },
  { value: ReportTargetType.BLOG_POST, label: 'Blog Posts' },
  { value: ReportTargetType.COMMENT, label: 'Comments' },
  { value: ReportTargetType.ITINERARY, label: 'Itineraries' },
  { value: ReportTargetType.REVIEW, label: 'Hotel Reviews' },
];

const SORT_OPTIONS: { value: ReportSortBy; label: string }[] = [
  { value: 'createdAt', label: 'Submitted Date' },
  { value: 'status', label: 'Status' },
  { value: 'reviewedAt', label: 'Reviewed Date' },
  { value: 'updatedAt', label: 'Updated Date' },
];

const PAGE_LIMIT = 20;

export function AdminReportsWorkspace({ initialData }: AdminReportsWorkspaceProps) {
  const [statusTab, setStatusTab] = React.useState<StatusTab>('ALL');
  const [targetTypeFilter, setTargetTypeFilter] = React.useState<'' | ReportTargetType>('');
  const [sortBy, setSortBy] = React.useState<ReportSortBy>('createdAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState<number>(initialData?.page ?? 1);

  const [data, setData] = React.useState<PaginatedReportsResponse>(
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

  const [resolveTarget, setResolveTarget] = React.useState<{
    report: AdminReportItem;
    action: ReportResolutionStatus;
  } | null>(null);
  const [directDeleteOpen, setDirectDeleteOpen] = React.useState(false);

  const loadReports = React.useCallback(
    async (
      nextStatus: StatusTab,
      nextTargetType: '' | ReportTargetType,
      nextPage: number,
      nextSortBy: ReportSortBy,
      nextSortOrder: 'asc' | 'desc',
    ) => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await adminModerationApi.listReports({
          status: nextStatus === 'ALL' ? undefined : nextStatus,
          targetType: nextTargetType || undefined,
          page: nextPage,
          limit: PAGE_LIMIT,
          sortBy: nextSortBy,
          sortOrder: nextSortOrder,
        });
        setData(res);
        setPage(res.page);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load moderation reports.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!initialData) {
      void loadReports('ALL', '', 1, 'createdAt', 'desc');
    }
  }, [initialData, loadReports]);

  const hasFilters = statusTab !== 'ALL' || Boolean(targetTypeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Admin Console
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <span className="text-xs font-medium text-text-muted">Content Moderation</span>
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Content Moderation Queue</h1>
          <p className="text-sm text-text-muted">
            Review reported blog posts, comments, public itineraries, and hotel reviews; dismiss, hide, or permanently delete offending content.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={() =>
              void loadReports(statusTab, targetTypeFilter, page, sortBy, sortOrder)
            }
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/admin/audit-logs">
            <Button type="button" variant="outline" size="md">
              Audit Logs
            </Button>
          </Link>
          <Button
            type="button"
            variant="danger"
            size="md"
            onClick={() => setDirectDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Direct Delete Content
          </Button>
        </div>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter reports by status">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusTab(tab.id);
                    void loadReports(tab.id, targetTypeFilter, 1, sortBy, sortOrder);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-surface-muted text-text-muted hover:text-text'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:flex lg:items-end">
            <div className="sm:min-w-44">
              <Select
                label="Content Type"
                value={targetTypeFilter}
                onChange={(e) => {
                  const nextType = e.target.value as '' | ReportTargetType;
                  setTargetTypeFilter(nextType);
                  void loadReports(statusTab, nextType, 1, sortBy, sortOrder);
                }}
                options={TARGET_TYPE_OPTIONS}
              />
            </div>

            <div className="sm:min-w-40">
              <Select
                label="Sort By"
                value={sortBy}
                onChange={(e) => {
                  const nextSort = e.target.value as ReportSortBy;
                  setSortBy(nextSort);
                  void loadReports(statusTab, targetTypeFilter, 1, nextSort, sortOrder);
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
                void loadReports(statusTab, targetTypeFilter, 1, sortBy, nextOrder);
              }}
            >
              <ArrowDownUp className="h-4 w-4" />
              {sortOrder === 'desc' ? 'Desc' : 'Asc'}
            </Button>
          </div>
        </div>
      </Card>

      <ErrorBanner
        title="Could Not Load Reports"
        message={errorMessage}
        onRetry={() =>
          void loadReports(statusTab, targetTypeFilter, page, sortBy, sortOrder)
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
          title="No moderation reports found"
          description={
            hasFilters
              ? 'Try clearing the status or content-type filters.'
              : 'Submitted content reports will appear here for administrator review.'
          }
          icon={<Flag className="h-6 w-6" />}
          action={
            hasFilters ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusTab('ALL');
                  setTargetTypeFilter('');
                  void loadReports('ALL', '', 1, sortBy, sortOrder);
                }}
              >
                Show All Reports
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((report) => {
            const reporter = formatReportUserDisplay(report.reporter);
            const reviewer = formatReportUserDisplay(report.reviewedBy);
            const isPending = report.status === ReportStatus.PENDING;
            const previewHref =
              report.status !== ReportStatus.CONTENT_DELETED
                ? getPublicContentHref(report.targetType, report.targetId)
                : null;

            return (
              <Card key={report.id} className="space-y-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getReportStatusVariant(report.status)}>
                        {report.status}
                      </Badge>
                      <Badge variant="primary">{getTargetTypeLabel(report.targetType)}</Badge>
                      <span className="font-mono text-xs text-text-subtle">
                        Target ID: {report.targetId}
                      </span>
                      {previewHref && (
                        <Link
                          href={previewHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline underline-offset-2"
                        >
                          <span>Inspect target</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-text">{report.reason}</h2>

                    {report.details && (
                      <p className="rounded-lg border border-border bg-surface-muted/40 px-3 py-2 text-sm text-text-muted">
                        {report.details}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                      {reporter && (
                        <span>
                          Reported by: <span className="font-medium text-text">{reporter.name}</span>
                          {reporter.email ? ` (${reporter.email})` : ''}
                        </span>
                      )}
                      <span>Submitted: {formatModerationDateTime(report.createdAt)}</span>
                    </div>

                    {!isPending && (
                      <div className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-xs text-text-muted">
                        <span className="font-semibold text-text">Resolution:</span> {report.status}
                        {reviewer ? ` by ${reviewer.name}` : ''}
                        {report.reviewedAt ? ` on ${formatModerationDateTime(report.reviewedAt)}` : ''}
                        {report.resolutionNotes ? ` — "${report.resolutionNotes}"` : ''}
                      </div>
                    )}
                  </div>

                  {isPending && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setResolveTarget({ report, action: ReportStatus.DISMISSED })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Dismiss
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setResolveTarget({ report, action: ReportStatus.CONTENT_HIDDEN })
                        }
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide Content
                      </Button>

                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          setResolveTarget({ report, action: ReportStatus.CONTENT_DELETED })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Content
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={(nextPage) =>
              void loadReports(statusTab, targetTypeFilter, nextPage, sortBy, sortOrder)
            }
          />
        </div>
      )}

      <ResolveReportModal
        report={resolveTarget?.report ?? null}
        initialAction={resolveTarget?.action}
        onClose={() => setResolveTarget(null)}
        onResolved={() => {
          const nextPage =
            statusTab === ReportStatus.PENDING && data.data.length === 1 && page > 1
              ? page - 1
              : page;
          void loadReports(statusTab, targetTypeFilter, nextPage, sortBy, sortOrder);
        }}
      />

      <DirectDeleteContentModal
        open={directDeleteOpen}
        onClose={() => setDirectDeleteOpen(false)}
        onDeleted={() => {
          const nextPage =
            statusTab === ReportStatus.PENDING && data.data.length === 1 && page > 1
              ? page - 1
              : page;
          void loadReports(statusTab, targetTypeFilter, nextPage, sortBy, sortOrder);
        }}
      />
    </div>
  );
}
