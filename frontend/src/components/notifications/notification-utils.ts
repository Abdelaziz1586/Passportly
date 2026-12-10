import { BadgeVariant } from '@/config/theme';
import { NotificationType, Role } from '@/types/enums';
import { NotificationItem } from '@/types/notifications';

export interface NotificationTargetLink {
  href: string;
  label: string;
}

export const NOTIFICATION_TYPE_META: Record<
  NotificationType,
  { label: string; variant: BadgeVariant }
> = {
  [NotificationType.BOOKING_CONFIRMED]: { label: 'Booking Confirmed', variant: 'success' },
  [NotificationType.BOOKING_CANCELLED]: { label: 'Booking Cancelled', variant: 'danger' },
  [NotificationType.BOOKING_HOLD_EXPIRED]: { label: 'Hold Expired', variant: 'warning' },
  [NotificationType.PAYMENT_SUCCEEDED]: { label: 'Payment Succeeded', variant: 'success' },
  [NotificationType.PAYMENT_FAILED]: { label: 'Payment Failed', variant: 'danger' },
  [NotificationType.REFUND_PROCESSED]: { label: 'Refund Update', variant: 'info' },
  [NotificationType.FLIGHT_SCHEDULE_CHANGED]: { label: 'Schedule Changed', variant: 'warning' },
  [NotificationType.FLIGHT_CANCELLED]: { label: 'Flight Cancelled', variant: 'danger' },
  [NotificationType.PROVIDER_DEACTIVATED]: { label: 'Provider Deactivated', variant: 'warning' },
  [NotificationType.PROVIDER_REACTIVATED]: { label: 'Provider Reactivated', variant: 'success' },
  [NotificationType.ACCOUNT_SUSPENDED]: { label: 'Account Suspended', variant: 'danger' },
  [NotificationType.ACCOUNT_REACTIVATED]: { label: 'Account Reactivated', variant: 'success' },
  [NotificationType.MODERATION_ACTION]: { label: 'Moderation', variant: 'accent' },
  [NotificationType.SYSTEM]: { label: 'System', variant: 'primary' },
};

export function getNotificationTypeMeta(type: NotificationType | string): {
  label: string;
  variant: BadgeVariant;
} {
  return (
    NOTIFICATION_TYPE_META[type as NotificationType] ?? {
      label: String(type).replace(/_/g, ' '),
      variant: 'neutral',
    }
  );
}

export function resolveNotificationTarget(
  notification: NotificationItem,
  userRole?: Role,
): NotificationTargetLink | null {
  const entityType = notification.relatedEntityType?.trim();
  const entityId = notification.relatedEntityId?.trim();
  const textLower = `${notification.title} ${notification.message}`.toLowerCase();

  switch (entityType) {
    case 'FlightBooking':
      return entityId
        ? { href: `/bookings/flights/${encodeURIComponent(entityId)}`, label: 'View flight booking' }
        : { href: '/bookings/flights', label: 'View flight bookings' };

    case 'HotelBooking':
      return entityId
        ? { href: `/bookings/hotels/${encodeURIComponent(entityId)}`, label: 'View hotel booking' }
        : { href: '/bookings/hotels', label: 'View hotel bookings' };

    case 'flight':
    case 'Flight':
      return entityId
        ? { href: `/flights/${encodeURIComponent(entityId)}`, label: 'View flight' }
        : { href: '/flights', label: 'Search flights' };

    case 'Airline':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/providers', label: 'Manage providers' };
      }
      if (userRole === Role.AIRLINE_MODERATOR) {
        return { href: '/moderator/airline', label: 'Open airline portal' };
      }
      return null;

    case 'Hotel':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/providers', label: 'Manage providers' };
      }
      if (userRole === Role.HOTEL_MODERATOR) {
        return { href: '/moderator/hotel', label: 'Open hotel portal' };
      }
      return entityId
        ? { href: `/hotels/${encodeURIComponent(entityId)}`, label: 'View hotel' }
        : { href: '/hotels', label: 'Browse hotels' };

    case 'Report':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/reports', label: 'Open moderation queue' };
      }
      return null;

    case 'BlogPost':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/reports', label: 'View reports queue' };
      }
      if (textLower.includes('removed') || textLower.includes('deleted') || textLower.includes('hidden')) {
        return { href: '/blog/mine', label: 'Go to my posts' };
      }
      return entityId
        ? { href: `/blog/${encodeURIComponent(entityId)}`, label: 'View story' }
        : { href: '/blog', label: 'Browse blog' };

    case 'Comment':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/reports', label: 'View reports queue' };
      }
      return { href: '/blog', label: 'Go to travel blog' };

    case 'Itinerary':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/reports', label: 'View reports queue' };
      }
      if (textLower.includes('removed') || textLower.includes('deleted')) {
        return { href: '/itineraries', label: 'Go to my itineraries' };
      }
      return entityId
        ? { href: `/itineraries/${encodeURIComponent(entityId)}`, label: 'View itinerary' }
        : { href: '/itineraries', label: 'My itineraries' };

    case 'Review':
      if (userRole === Role.ADMIN) {
        return { href: '/admin/reports', label: 'View reports queue' };
      }
      return { href: '/bookings/hotels', label: 'View hotel bookings' };

    case 'Refund':
    case 'Payment':
      if (textLower.includes('hotel')) {
        return { href: '/bookings/hotels', label: 'View hotel bookings' };
      }
      return { href: '/bookings/flights', label: 'View flight bookings' };

    case 'User':
      if (textLower.includes('temporary password') || textLower.includes('reset your password')) {
        return {
          href: '/profile?tab=security&forcePasswordChange=1',
          label: 'Update password',
        };
      }
      return { href: '/profile', label: 'View profile' };

    default:
      if (
        notification.type === NotificationType.BOOKING_CONFIRMED ||
        notification.type === NotificationType.BOOKING_CANCELLED ||
        notification.type === NotificationType.BOOKING_HOLD_EXPIRED
      ) {
        return {
          href: textLower.includes('hotel') ? '/bookings/hotels' : '/bookings/flights',
          label: 'View bookings',
        };
      }
      return null;
  }
}

export function formatRelativeNotificationTime(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatNotificationDateTime(dateStr?: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
