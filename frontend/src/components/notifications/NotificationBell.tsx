'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  formatRelativeNotificationTime,
  getNotificationTypeMeta,
  resolveNotificationTarget,
} from '@/components/notifications/notification-utils';
import { Badge, Button, ErrorBanner, Spinner, useToast } from '@/components/ui';
import { getErrorMessage } from '@/lib/api/client';
import {
  emitNotificationsUpdated,
  NOTIFICATIONS_UPDATED_EVENT,
  notificationsApi,
  NotificationsSyncSource,
} from '@/lib/api/notifications';
import { NotificationItem } from '@/types/notifications';

const DROPDOWN_LIMIT = 6;
const POLL_INTERVAL_MS = 45_000;

export function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [hasLoaded, setHasLoaded] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [markingId, setMarkingId] = React.useState<string | null>(null);
  const [markingAll, setMarkingAll] = React.useState(false);

  const containerRef = React.useRef<HTMLDivElement>(null);

  const fetchNotifications = React.useCallback(async (silent = false) => {
    if (!isAuthenticated) return;
    if (!silent) {
      setLoading(true);
    }
    setErrorMessage(null);
    try {
      const res = await notificationsApi.listMine({
        page: 1,
        limit: DROPDOWN_LIMIT,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      setItems(res.data);
      setUnreadCount(res.unreadCount);
      setHasLoaded(true);
    } catch (err) {
      if (!silent) {
        setErrorMessage(getErrorMessage(err, 'Unable to load notifications.'));
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
      setUnreadCount(0);
      setHasLoaded(false);
      setOpen(false);
      return;
    }
    void fetchNotifications(true);
  }, [isAuthenticated, user?.id, fetchNotifications]);

  React.useEffect(() => {
    if (!isAuthenticated) return;

    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<{ source?: NotificationsSyncSource }>).detail;
      if (detail?.source === 'bell') return;
      void fetchNotifications(true);
    };
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchNotifications(true);
      }
    };

    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchNotifications(true);
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, fetchNotifications]);

  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  if (!isAuthenticated) return null;

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void fetchNotifications(!hasLoaded ? false : true);
    }
  };

  const handleMarkAsRead = async (notification: NotificationItem, closeImmediately = false) => {
    if (closeImmediately) {
      setOpen(false);
    }
    if (notification.isRead) {
      return;
    }
    setMarkingId(notification.id);
    try {
      const updated = await notificationsApi.markAsRead(notification.id);
      setItems((prev) =>
        prev.map((item) => (item.id === notification.id ? { ...item, ...updated, isRead: true } : item)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      emitNotificationsUpdated('bell');
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Could not update notification',
        description: getErrorMessage(err),
      });
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      const res = await notificationsApi.markAllAsRead();
      const nowIso = res.readAt || new Date().toISOString();
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true, readAt: item.readAt || nowIso })));
      setUnreadCount(0);
      emitNotificationsUpdated('bell');
      toast({
        variant: 'success',
        title: 'Notifications cleared',
        description:
          res.modifiedCount > 0
            ? `Marked ${res.modifiedCount} notification${res.modifiedCount === 1 ? '' : 's'} as read.`
            : 'All notifications are already read.',
      });
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Action failed',
        description: getErrorMessage(err),
      });
    } finally {
      setMarkingAll(false);
    }
  };

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:bg-surface-muted hover:text-text cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 py-0.5 text-[10px] leading-none font-bold text-accent-foreground shadow-sm">
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-muted/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-text">Notifications</h3>
              {unreadCount > 0 && <Badge variant="accent">{unreadCount} unread</Badge>}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void fetchNotifications(false)}
                disabled={loading}
                aria-label="Refresh notifications"
                className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-surface hover:text-text cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              {unreadCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  isLoading={markingAll}
                  onClick={() => void handleMarkAllRead()}
                  className="h-7 px-2 text-xs text-primary hover:bg-primary-soft"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-border">
            {loading && !hasLoaded ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-text-muted">
                <Spinner className="h-4 w-4" />
                <span>Loading notifications...</span>
              </div>
            ) : errorMessage ? (
              <div className="p-3">
                <ErrorBanner
                  title="Could Not Load Notifications"
                  message={errorMessage}
                  onRetry={() => void fetchNotifications(false)}
                />
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Bell className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-text">All caught up</p>
                <p className="mt-0.5 text-xs text-text-muted">
                  You have no notifications right now.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const meta = getNotificationTypeMeta(item.type);
                const target = resolveNotificationTarget(item, user?.role);
                const relativeTime = formatRelativeNotificationTime(item.createdAt);
                const isBusy = markingId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`px-4 py-3 transition-colors ${
                      item.isRead ? 'bg-surface hover:bg-surface-muted/40' : 'bg-primary-soft/35 hover:bg-primary-soft/55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!item.isRead && (
                          <span
                            aria-label="Unread notification"
                            className="h-2 w-2 shrink-0 rounded-full bg-accent"
                          />
                        )}
                        <Badge variant={meta.variant} className="text-[11px]">
                          {meta.label}
                        </Badge>
                        {relativeTime && (
                          <span className="text-[11px] text-text-subtle">{relativeTime}</span>
                        )}
                      </div>

                      {!item.isRead && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleMarkAsRead(item)}
                          aria-label="Mark notification as read"
                          title="Mark as read"
                          className="shrink-0 rounded-md p-1 text-primary transition-colors hover:bg-primary-soft cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? <Spinner className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                        </button>
                      )}
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-text">{item.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-text-muted">
                      {item.message}
                    </p>

                    {target && (
                      <div className="mt-2">
                        <Link
                          href={target.href}
                          onClick={() => {
                            if (!item.isRead) {
                              void handleMarkAsRead(item, true);
                            } else {
                              setOpen(false);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline underline-offset-2"
                        >
                          <span>{target.label}</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-border bg-surface-muted/40 px-4 py-2.5 text-center">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-2"
            >
              <span>View all notifications</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
