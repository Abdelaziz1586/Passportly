'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  formatNotificationDateTime,
  formatRelativeNotificationTime,
  getNotificationTypeMeta,
  NOTIFICATION_TYPE_META,
  resolveNotificationTarget,
} from '@/components/notifications/notification-utils';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Pagination,
  Select,
  SkeletonCard,
  useToast,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api/client';
import {
  emitNotificationsUpdated,
  NOTIFICATIONS_UPDATED_EVENT,
  notificationsApi,
  NotificationsSyncSource,
} from '@/lib/api/notifications';
import { NotificationType } from '@/types/enums';
import {
  NotificationItem,
  NotificationSortBy,
  PaginatedNotificationsResponse,
} from '@/types/notifications';

export interface NotificationsCenterProps {
  initialData?: PaginatedNotificationsResponse | null;
}

type ReadFilter = 'ALL' | 'UNREAD';

const READ_FILTER_TABS: { id: ReadFilter; label: string }[] = [
  { id: 'ALL', label: 'All Notifications' },
  { id: 'UNREAD', label: 'Unread Only' },
];

const SORT_OPTIONS: { value: NotificationSortBy; label: string }[] = [
  { value: 'createdAt', label: 'Date Received' },
  { value: 'isRead', label: 'Read Status' },
  { value: 'type', label: 'Notification Type' },
  { value: 'readAt', label: 'Read Timestamp' },
];

const TYPE_OPTIONS: { value: '' | NotificationType; label: string }[] = [
  { value: '', label: 'All Notification Types' },
  ...(Object.keys(NOTIFICATION_TYPE_META) as NotificationType[]).map((type) => ({
    value: type,
    label: NOTIFICATION_TYPE_META[type].label,
  })),
];

const PAGE_LIMIT = 20;

export function NotificationsCenter({ initialData }: NotificationsCenterProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [readFilter, setReadFilter] = React.useState<ReadFilter>('ALL');
  const [typeFilter, setTypeFilter] = React.useState<'' | NotificationType>('');
  const [sortBy, setSortBy] = React.useState<NotificationSortBy>('createdAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState<number>(initialData?.page ?? 1);

  const [data, setData] = React.useState<PaginatedNotificationsResponse>(
    initialData ?? {
      data: [],
      unreadCount: 0,
      total: 0,
      page: 1,
      limit: PAGE_LIMIT,
      totalPages: 0,
    },
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [markingId, setMarkingId] = React.useState<string | null>(null);
  const [markingAll, setMarkingAll] = React.useState(false);

  const loadNotifications = React.useCallback(
    async (
      nextReadFilter: ReadFilter,
      nextType: '' | NotificationType,
      nextPage: number,
      nextSortBy: NotificationSortBy,
      nextSortOrder: 'asc' | 'desc',
    ) => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await notificationsApi.listMine({
          unreadOnly: nextReadFilter === 'UNREAD' ? true : undefined,
          type: nextType || undefined,
          page: nextPage,
          limit: PAGE_LIMIT,
          sortBy: nextSortBy,
          sortOrder: nextSortOrder,
        });
        setData(res);
        setPage(res.page);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load your notifications.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!initialData) {
      void loadNotifications('ALL', '', 1, 'createdAt', 'desc');
    }
  }, [initialData, loadNotifications]);

  React.useEffect(() => {
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<{ source?: NotificationsSyncSource }>).detail;
      if (detail?.source === 'center') return;
      void loadNotifications(readFilter, typeFilter, page, sortBy, sortOrder);
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
  }, [readFilter, typeFilter, page, sortBy, sortOrder, loadNotifications]);

  const handleMarkAsRead = async (notification: NotificationItem, silentToast = false) => {
    if (notification.isRead) return;
    setMarkingId(notification.id);
    try {
      const updated = await notificationsApi.markAsRead(notification.id);

      if (readFilter === 'UNREAD') {
        const nextPage = data.data.length === 1 && page > 1 ? page - 1 : page;
        await loadNotifications(readFilter, typeFilter, nextPage, sortBy, sortOrder);
      } else {
        setData((prev) => ({
          ...prev,
          unreadCount: Math.max(0, prev.unreadCount - 1),
          data: prev.data.map((item) =>
            item.id === notification.id
              ? { ...item, ...updated, isRead: true, readAt: updated.readAt ?? new Date().toISOString() }
              : item,
          ),
        }));
      }

      emitNotificationsUpdated('center');
      if (!silentToast) {
        toast({
          variant: 'success',
          title: 'Marked as read',
          description: `"${notification.title}" marked as read.`,
        });
      }
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Could not mark notification as read',
        description: getErrorMessage(err),
      });
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (data.unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      const res = await notificationsApi.markAllAsRead();
      emitNotificationsUpdated('center');
      toast({
        variant: 'success',
        title: 'All notifications marked as read',
        description:
          res.modifiedCount > 0
            ? `${res.modifiedCount} notification${res.modifiedCount === 1 ? '' : 's'} updated.`
            : 'No unread notifications remained.',
      });

      if (readFilter === 'UNREAD') {
        await loadNotifications(readFilter, typeFilter, 1, sortBy, sortOrder);
      } else {
        const readAt = res.readAt || new Date().toISOString();
        setData((prev) => ({
          ...prev,
          unreadCount: 0,
          data: prev.data.map((item) => ({ ...item, isRead: true, readAt: item.readAt || readAt })),
        }));
      }
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Failed to mark all as read',
        description: getErrorMessage(err),
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-text sm:text-3xl">Notifications Center</h1>
            <Badge variant={data.unreadCount > 0 ? 'accent' : 'success'}>
              {data.unreadCount} unread
            </Badge>
          </div>
          <p className="text-sm text-text-muted">
            Stay up to date with booking confirmations, hold expirations, payment updates, flight changes, and moderation alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loading}
            onClick={() => void loadNotifications(readFilter, typeFilter, page, sortBy, sortOrder)}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={data.unreadCount === 0}
            isLoading={markingAll}
            onClick={() => void handleMarkAllRead()}
          >
            <CheckCheck className="h-4 w-4" />
            Mark All as Read
          </Button>
        </div>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter notifications by read status">
            {READ_FILTER_TABS.map((tab) => {
              const selected = readFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setReadFilter(tab.id);
                    void loadNotifications(tab.id, typeFilter, 1, sortBy, sortOrder);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-surface-muted text-text-muted hover:text-text'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'UNREAD' && data.unreadCount > 0 ? ` (${data.unreadCount})` : ''}
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:flex lg:items-end">
            <div className="sm:min-w-52">
              <Select
                label="Type"
                value={typeFilter}
                onChange={(e) => {
                  const nextType = e.target.value as '' | NotificationType;
                  setTypeFilter(nextType);
                  void loadNotifications(readFilter, nextType, 1, sortBy, sortOrder);
                }}
                options={TYPE_OPTIONS}
              />
            </div>

            <div className="sm:min-w-44">
              <Select
                label="Sort By"
                value={sortBy}
                onChange={(e) => {
                  const nextSort = e.target.value as NotificationSortBy;
                  setSortBy(nextSort);
                  void loadNotifications(readFilter, typeFilter, 1, nextSort, sortOrder);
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
                void loadNotifications(readFilter, typeFilter, 1, sortBy, nextOrder);
              }}
            >
              <ArrowDownUp className="h-4 w-4" />
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </Button>
          </div>
        </div>
      </Card>

      <ErrorBanner
        title="Could Not Load Notifications"
        message={errorMessage}
        onRetry={() => void loadNotifications(readFilter, typeFilter, page, sortBy, sortOrder)}
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : data.data.length === 0 ? (
        <EmptyState
          title={
            readFilter === 'UNREAD'
              ? 'No unread notifications'
              : typeFilter
                ? 'No notifications match this filter'
                : 'No notifications yet'
          }
          description={
            readFilter === 'UNREAD' || typeFilter
              ? 'Try switching back to All Notifications or clearing the type filter.'
              : 'Important booking, payment, flight, and account updates will appear here.'
          }
          icon={<Bell className="h-6 w-6" />}
          action={
            readFilter === 'UNREAD' || typeFilter ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setReadFilter('ALL');
                  setTypeFilter('');
                  void loadNotifications('ALL', '', 1, sortBy, sortOrder);
                }}
              >
                Show All Notifications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((notification) => {
            const meta = getNotificationTypeMeta(notification.type);
            const target = resolveNotificationTarget(notification, user?.role);
            const relTime = formatRelativeNotificationTime(notification.createdAt);
            const fullTime = formatNotificationDateTime(notification.createdAt);
            const readTime = formatNotificationDateTime(notification.readAt);
            const isBusy = markingId === notification.id;

            return (
              <Card
                key={notification.id}
                className={`transition-colors ${
                  notification.isRead
                    ? 'border-border bg-surface'
                    : 'border-primary/35 bg-primary-soft/25'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.isRead ? (
                        <Badge variant="accent">Unread</Badge>
                      ) : (
                        <Badge variant="neutral">Read</Badge>
                      )}
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      {relTime && (
                        <span
                          title={fullTime || undefined}
                          suppressHydrationWarning
                          className="inline-flex items-center gap-1 text-xs text-text-subtle"
                        >
                          <Clock className="h-3.5 w-3.5" />
                          {relTime}
                          {fullTime && fullTime !== relTime ? ` (${fullTime})` : ''}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-text">{notification.title}</h2>
                    <p className="text-sm leading-relaxed text-text-muted">{notification.message}</p>

                    {notification.isRead && readTime && (
                      <p suppressHydrationWarning className="text-xs text-text-subtle">
                        Read on {readTime}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    {!notification.isRead && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={isBusy}
                        onClick={() => void handleMarkAsRead(notification)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Read
                      </Button>
                    )}

                    {target && (
                      <Link
                        href={target.href}
                        onClick={() => {
                          if (!notification.isRead) {
                            void handleMarkAsRead(notification, true);
                          }
                        }}
                      >
                        <Button type="button" variant="primary" size="sm">
                          <span>{target.label}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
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
              void loadNotifications(readFilter, typeFilter, nextPage, sortBy, sortOrder)
            }
          />
        </div>
      )}
    </div>
  );
}
