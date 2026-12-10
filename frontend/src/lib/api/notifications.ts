import { apiFetch } from '@/lib/api/client';
import {
  ListNotificationsQuery,
  MarkAllNotificationsReadResponse,
  NotificationItem,
  PaginatedNotificationsResponse,
} from '@/types/notifications';

export const NOTIFICATIONS_UPDATED_EVENT = 'passportly:notifications-updated';

export type NotificationsSyncSource = 'bell' | 'center';

export function emitNotificationsUpdated(source?: NotificationsSyncSource): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ source?: NotificationsSyncSource }>(NOTIFICATIONS_UPDATED_EVENT, {
        detail: { source },
      }),
    );
  }
}

export function buildNotificationsQueryParams(
  query?: ListNotificationsQuery,
): Record<string, string | number | boolean | undefined> | undefined {
  if (!query) return undefined;
  return {
    page: query.page,
    limit: query.limit,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
    unreadOnly: query.unreadOnly === true ? true : undefined,
    type: query.type,
  };
}

export const notificationsApi = {
  listMine(query?: ListNotificationsQuery): Promise<PaginatedNotificationsResponse> {
    return apiFetch<PaginatedNotificationsResponse>('/notifications', {
      method: 'GET',
      query: buildNotificationsQueryParams(query),
    });
  },

  markAsRead(id: string): Promise<NotificationItem> {
    return apiFetch<NotificationItem>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllAsRead(): Promise<MarkAllNotificationsReadResponse> {
    return apiFetch<MarkAllNotificationsReadResponse>('/notifications/read-all', {
      method: 'PATCH',
    });
  },
};
