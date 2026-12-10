import { buildNotificationsQueryParams } from '@/lib/api/notifications';
import { serverApiFetch } from '@/lib/api/server';
import {
  ListNotificationsQuery,
  PaginatedNotificationsResponse,
} from '@/types/notifications';

export const notificationsServerApi = {
  listMine(query?: ListNotificationsQuery): Promise<PaginatedNotificationsResponse> {
    return serverApiFetch<PaginatedNotificationsResponse>('/notifications', {
      query: buildNotificationsQueryParams(query),
      withAuthCookies: true,
    });
  },
};
