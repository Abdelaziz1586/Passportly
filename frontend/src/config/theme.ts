import {
  AccountStatus,
  BookingStatus,
  FlightStatus,
  PaymentStatus,
  PostStatus,
  ReportStatus,
  Role,
} from '@/types/enums';

export const BRAND = {
  name: 'Passportly',
  tagline: 'Plan every mile. Book every stay.',
  description:
    'Integrated flight & hotel booking, day-by-day itinerary planning, FX-aware trip budgeting, and travel community platform.',
  primaryName: 'Ocean Teal',
  accentName: 'Sunset Coral',
} as const;

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export function getBookingStatusVariant(status: BookingStatus | string): BadgeVariant {
  switch (status) {
    case BookingStatus.CONFIRMED:
    case BookingStatus.COMPLETED:
      return 'success';
    case BookingStatus.HELD:
    case BookingStatus.PENDING_PAYMENT:
      return 'warning';
    case BookingStatus.CANCELLED:
    case BookingStatus.EXPIRED:
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getPaymentStatusVariant(status: PaymentStatus | string): BadgeVariant {
  switch (status) {
    case PaymentStatus.SUCCEEDED:
      return 'success';
    case PaymentStatus.PENDING:
    case PaymentStatus.PROCESSING:
      return 'warning';
    case PaymentStatus.FAILED:
    case PaymentStatus.EXPIRED:
    case PaymentStatus.CANCELLED:
      return 'danger';
    case PaymentStatus.REFUNDED:
    case PaymentStatus.PARTIALLY_REFUNDED:
      return 'info';
    default:
      return 'neutral';
  }
}

export function getAccountStatusVariant(status: AccountStatus | string): BadgeVariant {
  switch (status) {
    case AccountStatus.ACTIVE:
      return 'success';
    case AccountStatus.SUSPENDED:
      return 'warning';
    case AccountStatus.DEACTIVATED:
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getFlightStatusVariant(status: FlightStatus | string): BadgeVariant {
  switch (status) {
    case FlightStatus.SCHEDULED:
      return 'info';
    case FlightStatus.DEPARTED:
    case FlightStatus.COMPLETED:
      return 'success';
    case FlightStatus.DELAYED:
      return 'warning';
    case FlightStatus.CANCELLED:
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getPostStatusVariant(status: PostStatus | string): BadgeVariant {
  switch (status) {
    case PostStatus.PUBLISHED:
      return 'success';
    case PostStatus.DRAFT:
      return 'warning';
    default:
      return 'neutral';
  }
}

export function getReportStatusVariant(status: ReportStatus | string): BadgeVariant {
  switch (status) {
    case ReportStatus.PENDING:
      return 'warning';
    case ReportStatus.DISMISSED:
      return 'neutral';
    case ReportStatus.CONTENT_HIDDEN:
      return 'accent';
    case ReportStatus.CONTENT_DELETED:
      return 'danger';
    default:
      return 'neutral';
  }
}

export function getRoleLabel(role: Role | string): string {
  switch (role) {
    case Role.ADMIN:
      return 'Administrator';
    case Role.AIRLINE_MODERATOR:
      return 'Airline Moderator';
    case Role.HOTEL_MODERATOR:
      return 'Hotel Moderator';
    case Role.REGISTERED_USER:
      return 'Traveler';
    default:
      return String(role);
  }
}
