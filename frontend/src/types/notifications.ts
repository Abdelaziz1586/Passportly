import { PaginatedResponse, PaginationParams } from '@/types/api';
import { NotificationType } from '@/types/enums';

export type NotificationSortBy = 'createdAt' | 'readAt' | 'isRead' | 'type';

export interface NotificationItem {
  id: string;
  recipient: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  isRead: boolean;
  readAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ListNotificationsQuery extends PaginationParams {
  unreadOnly?: boolean;
  type?: NotificationType;
  sortBy?: NotificationSortBy;
}

export interface PaginatedNotificationsResponse extends PaginatedResponse<NotificationItem> {
  unreadCount: number;
}

export interface MarkAllNotificationsReadResponse {
  message: string;
  modifiedCount: number;
  readAt: string;
}
