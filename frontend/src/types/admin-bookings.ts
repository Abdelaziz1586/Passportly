import { PaginatedResponse, PaginationParams } from '@/types/api';
import { BookingStatus, BookingType } from '@/types/enums';

export type AdminBookingSortBy = 'createdAt' | 'updatedAt' | 'totalPrice' | 'status';

export interface ListAdminBookingsQuery extends PaginationParams {
  bookingType?: BookingType;
  status?: BookingStatus;
  userId?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: AdminBookingSortBy;
}

export interface AdminBookingUserSummary {
  id: string;
  firstName?: string;
  lastName?: string;
  email: string;
}

export interface AdminBookingFlightLeg {
  flight?:
    | string
    | {
        _id?: string;
        id?: string;
        flightNumber?: string;
        departureTime?: string;
        arrivalTime?: string;
      };
  cabinClass?: string;
  direction?: string;
  price?: number;
  [key: string]: unknown;
}

export interface AdminBookingDetails {
  // Flight fields
  tripType?: string;
  passengerCounts?: {
    adults?: number;
    children?: number;
    infants?: number;
  };
  legs?: AdminBookingFlightLeg[];

  // Hotel fields
  hotel?:
    | string
    | {
        _id?: string;
        id?: string;
        name?: string;
        cityName?: string;
      };
  checkInDate?: string;
  checkOutDate?: string;
  nights?: number;
  guestCount?: number;
  rooms?: Array<Record<string, unknown>>;

  // Shared optional metadata
  holdExpiresAt?: string;
  cancellationReason?: string;
  refundAmount?: number;
  [key: string]: unknown;
}

export interface AdminBookingItem {
  id: string;
  bookingType: BookingType;
  bookingReference: string;
  user: AdminBookingUserSummary | string;
  status: BookingStatus;
  totalPrice: number;
  currency: string;
  details?: AdminBookingDetails;
  confirmedAt?: string;
  cancelledAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PaginatedAdminBookingsResponse = PaginatedResponse<AdminBookingItem>;
