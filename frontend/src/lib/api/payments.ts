import { apiFetch } from '@/lib/api/client';
import {
  BookingStatus,
  BookingType,
  PaymentStatus,
  RefundStatus,
} from '@/types/enums';

export interface BookingPoliciesResponse {
  bookingType: BookingType;
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
  holdExpiresAt: string | null;
  policies: Record<string, unknown>;
  accepted: boolean;
  policyAcceptedAt: string | null;
  policyAcceptedBy: string | null;
}

export interface AcceptPoliciesResponse {
  bookingType: BookingType;
  bookingId: string;
  bookingReference: string;
  policyAcceptedAt: string;
  policyAcceptedBy: string;
}

export interface PaymentIntentResponse {
  paymentId: string;
  clientSecret: string;
  stripePaymentIntentId: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  bookingType: BookingType;
  bookingId: string;
  holdExpiresAt: string;
}

export interface PaymentResponse {
  id: string;
  bookingType: BookingType;
  bookingId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  stripePaymentIntentId: string | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefundResponse {
  id: string;
  paymentId: string;
  bookingType: BookingType;
  bookingId: string;
  amount: number;
  currency: string;
  status: RefundStatus;
  reason: string | null;
  policyCalculationNotes: string | null;
  failureReason: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function getBookingPolicies(
  type: BookingType,
  bookingId: string,
): Promise<BookingPoliciesResponse> {
  return apiFetch<BookingPoliciesResponse>(
    `/bookings/${encodeURIComponent(type)}/${encodeURIComponent(bookingId)}/policies`,
  );
}

export async function acceptBookingPolicies(
  type: BookingType,
  bookingId: string,
): Promise<AcceptPoliciesResponse> {
  return apiFetch<AcceptPoliciesResponse>(
    `/bookings/${encodeURIComponent(type)}/${encodeURIComponent(bookingId)}/accept-policies`,
    {
      method: 'POST',
      body: { accepted: true },
    },
  );
}

export async function createPaymentIntent(
  bookingType: BookingType,
  bookingId: string,
): Promise<PaymentIntentResponse> {
  return apiFetch<PaymentIntentResponse>('/payments', {
    method: 'POST',
    body: { bookingType, bookingId },
  });
}

export async function retryPaymentIntent(paymentId: string): Promise<PaymentIntentResponse> {
  return apiFetch<PaymentIntentResponse>(`/payments/${encodeURIComponent(paymentId)}/retry`, {
    method: 'POST',
  });
}

export async function getPaymentDetails(paymentId: string): Promise<PaymentResponse> {
  return apiFetch<PaymentResponse>(`/payments/${encodeURIComponent(paymentId)}`);
}

export async function getRefundDetails(refundId: string): Promise<RefundResponse> {
  return apiFetch<RefundResponse>(`/refunds/${encodeURIComponent(refundId)}`);
}
