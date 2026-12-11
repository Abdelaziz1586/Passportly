'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import type { Stripe } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js/pure';
import { Elements } from '@stripe/react-stripe-js';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { HoldCountdown } from '@/components/bookings/flights/HoldCountdown';
import { PolicySnapshotViewer } from '@/components/payments/PolicySnapshotViewer';
import { StripeCheckoutForm } from '@/components/payments/StripeCheckoutForm';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  PageLoading,
  useToast,
} from '@/components/ui';
import { getBookingStatusVariant, getPaymentStatusVariant } from '@/config/theme';
import { formatMoney } from '@/lib/api/bookings';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import {
  acceptBookingPolicies,
  createPaymentIntent,
  getBookingPolicies,
  getPaymentDetails,
  retryPaymentIntent,
  type BookingPoliciesResponse,
  type PaymentIntentResponse,
  type PaymentResponse,
} from '@/lib/api/payments';
import { BookingStatus, BookingType, PaymentStatus } from '@/types/enums';

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const HAS_VALID_STRIPE_KEY =
  PUBLISHABLE_KEY.startsWith('pk_') && !PUBLISHABLE_KEY.includes('replace_me');

let cachedStripePromise: Promise<Stripe | null> | null = null;
function getStripePromise(): Promise<Stripe | null> | null {
  if (!HAS_VALID_STRIPE_KEY) return null;
  if (!cachedStripePromise) {
    cachedStripePromise = loadStripe(PUBLISHABLE_KEY);
  }
  return cachedStripePromise;
}

export interface BookingPaymentWorkspaceProps {
  bookingType: BookingType;
  bookingId: string;
}

export function BookingPaymentWorkspace({
  bookingType,
  bookingId,
}: BookingPaymentWorkspaceProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [policyData, setPolicyData] = React.useState<BookingPoliciesResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [policyCheckbox, setPolicyCheckbox] = React.useState(false);
  const [isAccepting, setIsAccepting] = React.useState(false);
  const [acceptError, setAcceptError] = React.useState<string | null>(null);

  const [intent, setIntent] = React.useState<PaymentIntentResponse | null>(null);
  const [paymentStatus, setPaymentStatus] = React.useState<PaymentResponse | null>(null);
  const [isStartingPayment, setIsStartingPayment] = React.useState(false);
  const [isRetrying, setIsRetrying] = React.useState(false);
  const [isPolling, setIsPolling] = React.useState(false);
  const [paymentError, setPaymentError] = React.useState<string | null>(null);
  const [isHoldExpired, setIsHoldExpired] = React.useState(false);

  const detailHref =
    bookingType === BookingType.FLIGHT
      ? `/bookings/flights/${encodeURIComponent(bookingId)}`
      : `/bookings/hotels/${encodeURIComponent(bookingId)}`;
  const listHref =
    bookingType === BookingType.FLIGHT ? '/bookings/flights' : '/bookings/hotels';

  const loadPolicies = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getBookingPolicies(bookingType, bookingId);
      setPolicyData(data);
      setPolicyCheckbox(data.accepted);
      if (data.status === BookingStatus.EXPIRED) {
        setIsHoldExpired(true);
      }
    } catch (err) {
      setLoadError(
        getErrorMessage(err, 'Unable to load booking policies for payment.'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [bookingType, bookingId]);

  React.useEffect(() => {
    void loadPolicies();
  }, [loadPolicies]);

  const handleAcceptPolicies = async () => {
    if (!policyCheckbox || !policyData) return;
    setIsAccepting(true);
    setAcceptError(null);
    try {
      const res = await acceptBookingPolicies(bookingType, bookingId);
      setPolicyData((prev) =>
        prev
          ? {
              ...prev,
              accepted: true,
              policyAcceptedAt: res.policyAcceptedAt,
              policyAcceptedBy: res.policyAcceptedBy,
            }
          : prev,
      );
      toast({
        title: 'Policies accepted',
        description: 'You can now initialize your Stripe payment.',
        variant: 'success',
      });
    } catch (err) {
      setAcceptError(getErrorMessage(err, 'Could not record policy acceptance.'));
    } finally {
      setIsAccepting(false);
    }
  };

  const handleStartPayment = async () => {
    setIsStartingPayment(true);
    setPaymentError(null);
    try {
      const created = await createPaymentIntent(bookingType, bookingId);
      setIntent(created);
      setPaymentStatus(null);
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        const match = /\/payments\/([a-f\d]{24})\/retry/i.exec(err.message);
        if (match?.[1]) {
          try {
            const retried = await retryPaymentIntent(match[1]);
            setIntent(retried);
            setPaymentStatus(null);
            toast({
              title: 'Payment session resumed',
              description: 'Resumed your existing payment session before hold expiry.',
              variant: 'info',
            });
            return;
          } catch (retryErr) {
            setPaymentError(getErrorMessage(retryErr, 'Unable to resume existing payment.'));
            return;
          }
        }
      }
      setPaymentError(
        getErrorMessage(
          err,
          'Could not start payment. Ensure policies are accepted and your hold has not expired.',
        ),
      );
    } finally {
      setIsStartingPayment(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!intent) return;
    setIsRetrying(true);
    setPaymentError(null);
    try {
      const retried = await retryPaymentIntent(intent.paymentId);
      setIntent(retried);
      setPaymentStatus(null);
      toast({
        title: 'Payment session refreshed',
        description: 'You can try completing payment again before your hold expires.',
        variant: 'info',
      });
    } catch (err) {
      setPaymentError(getErrorMessage(err, 'Unable to retry payment.'));
    } finally {
      setIsRetrying(false);
    }
  };

  const pollPaymentConfirmation = React.useCallback(async () => {
    if (!intent) return;
    setIsPolling(true);
    setPaymentError(null);

    const maxAttempts = 30;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        const latest = await getPaymentDetails(intent.paymentId);
        setPaymentStatus(latest);
        if (latest.status === PaymentStatus.SUCCEEDED) {
          toast({
            title: 'Payment confirmed!',
            description: 'Your booking is now confirmed.',
            variant: 'success',
          });
          setIsPolling(false);
          router.push(detailHref);
          return;
        }
        if (
          latest.status === PaymentStatus.FAILED ||
          latest.status === PaymentStatus.CANCELLED ||
          latest.status === PaymentStatus.EXPIRED
        ) {
          setPaymentError(
            latest.failureReason || 'Payment did not succeed. You may retry while the hold is active.',
          );
          setIsPolling(false);
          return;
        }
      } catch (err) {
        setPaymentError(getErrorMessage(err, 'Unable to check payment status.'));
        setIsPolling(false);
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
    }

    setIsPolling(false);
    toast({
      title: 'Payment submitted to Stripe',
      description: 'Waiting for Stripe webhook confirmation. Check your booking status shortly.',
      variant: 'info',
    });
  }, [intent, detailHref, router, toast]);

  if (isLoading) {
    return <PageLoading message="Loading booking policies and payment session..." />;
  }

  if (loadError || !policyData) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to load payment page"
          message={loadError || 'Booking not found.'}
          onRetry={() => void loadPolicies()}
        />
        <Link href={listHref}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to My Bookings
          </Button>
        </Link>
      </div>
    );
  }

  const isConfirmed = policyData.status === BookingStatus.CONFIRMED;
  const isBlockedStatus =
    policyData.status === BookingStatus.EXPIRED ||
    policyData.status === BookingStatus.CANCELLED ||
    policyData.status === BookingStatus.COMPLETED ||
    isHoldExpired;
  const stripePromise = getStripePromise();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={detailHref}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            View Booking Details
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            Policies & Payment — {policyData.bookingReference}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Review and accept the provider policies, then complete Stripe test-mode payment before
            your hold expires.
          </p>
        </div>

        <Badge variant={getBookingStatusVariant(policyData.status)}>{policyData.status}</Badge>
      </div>

      {policyData.holdExpiresAt && policyData.status === BookingStatus.PENDING_PAYMENT && (
        <HoldCountdown
          expiresAt={policyData.holdExpiresAt}
          onExpire={() => setIsHoldExpired(true)}
          label={`Booking ${policyData.bookingReference} — complete payment within`}
        />
      )}

      {isConfirmed && (
        <Alert variant="success" title="This booking is already confirmed">
          <p>Payment has already succeeded for booking {policyData.bookingReference}.</p>
          <div className="mt-3">
            <Link href={detailHref}>
              <Button variant="primary" size="sm">
                View Booking & Receipt
              </Button>
            </Link>
          </div>
        </Alert>
      )}

      {isBlockedStatus && !isConfirmed && (
        <Alert variant="danger" title="This booking can no longer be paid">
          <p>
            Booking status is <strong>{isHoldExpired ? 'EXPIRED' : policyData.status}</strong>.
            Held inventory has been released. Start a new booking to reserve again.
          </p>
          <div className="mt-3">
            <Link href={bookingType === BookingType.FLIGHT ? '/flights' : '/hotels'}>
              <Button variant="primary" size="sm">
                Search Again
              </Button>
            </Link>
          </div>
        </Alert>
      )}

      {/* Step 1: Provider Policies */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-5 w-5 text-primary" />
              1. Provider Policy Snapshot
            </CardTitle>
            {policyData.accepted ? (
              <Badge variant="success">Accepted</Badge>
            ) : (
              <Badge variant="warning">Acceptance Required</Badge>
            )}
          </div>
          <CardDescription>
            These policies were captured when your booking was created and govern cancellations and
            refunds.
          </CardDescription>
        </CardHeader>

        <PolicySnapshotViewer bookingType={bookingType} policies={policyData.policies} />

        <ErrorBanner message={acceptError} title="Policy acceptance failed" />

        {policyData.accepted ? (
          <div className="flex items-center gap-2 rounded-lg bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Policies accepted
              {policyData.policyAcceptedAt
                ? ` on ${new Date(policyData.policyAcceptedAt).toLocaleString()}`
                : ''}
              .
            </span>
          </div>
        ) : (
          <div className="space-y-4 border-t border-border pt-4">
            <label className="flex items-start gap-3 text-sm text-text cursor-pointer">
              <input
                type="checkbox"
                checked={policyCheckbox}
                disabled={isBlockedStatus || isConfirmed || isAccepting}
                onChange={(e) => setPolicyCheckbox(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>
                {bookingType === BookingType.FLIGHT
                  ? "I have read and accept the airline's baggage and cancellation policies shown above."
                  : "I have read and accept the hotel's check-in, property rules, and cancellation policies shown above."}
              </span>
            </label>
            <Button
              variant="primary"
              onClick={() => void handleAcceptPolicies()}
              isLoading={isAccepting}
              disabled={!policyCheckbox || isBlockedStatus || isConfirmed}
            >
              Accept Policies & Continue
            </Button>
          </div>
        )}
      </Card>

      {/* Step 2: Stripe Payment */}
      {!isConfirmed && (
        <Card className="space-y-5">
          <CardHeader className="mb-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-5 w-5 text-primary" />
                2. Stripe Test-Mode Payment
              </CardTitle>
              {paymentStatus && (
                <Badge variant={getPaymentStatusVariant(paymentStatus.status)}>
                  {paymentStatus.status}
                </Badge>
              )}
            </div>
            <CardDescription>
              Bookings are confirmed strictly after Stripe verifies the payment via webhook.
            </CardDescription>
          </CardHeader>

          <ErrorBanner message={paymentError} title="Payment issue" />

          {!policyData.accepted ? (
            <Alert variant="info" title="Accept policies first">
              Explicit policy acceptance is required before creating a Stripe PaymentIntent.
            </Alert>
          ) : !intent ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-text-muted">
                Ready to pay. Click below to create a secure Stripe test-mode PaymentIntent for the
                server-calculated booking total.
              </p>
              <Button
                variant="primary"
                size="lg"
                isLoading={isStartingPayment}
                disabled={isBlockedStatus}
                onClick={() => void handleStartPayment()}
              >
                Initialize Stripe Payment
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/40 px-4 py-3 text-sm">
                <span className="text-text-muted">Amount Due</span>
                <span className="text-lg font-bold text-primary">
                  {formatMoney(intent.amount, intent.currency)}
                </span>
              </div>

              {isPolling && (
                <Alert variant="info" title="Verifying payment with Stripe...">
                  Waiting for Stripe webhook confirmation to mark your booking as CONFIRMED.
                </Alert>
              )}

              {!stripePromise ? (
                <Alert variant="warning" title="Stripe publishable key not configured">
                  Set <code>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> in <code>frontend/.env.local</code>{' '}
                  to a valid Stripe test publishable key (<code>pk_test_...</code>) to render
                  Stripe Elements. Your PaymentIntent (<code>{intent.stripePaymentIntentId}</code>)
                  was created successfully on the backend.
                </Alert>
              ) : (
                <Elements
                  key={intent.clientSecret}
                  stripe={stripePromise}
                  options={{
                    clientSecret: intent.clientSecret,
                    appearance: { theme: 'stripe' },
                  }}
                >
                  <StripeCheckoutForm
                    amount={intent.amount}
                    currency={intent.currency}
                    disabled={isBlockedStatus || isPolling}
                    onPaymentSubmitted={pollPaymentConfirmation}
                    onStripeError={(msg) => setPaymentError(msg)}
                  />
                </Elements>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-xs text-text-muted">
                  Payment ID: <code className="font-mono">{intent.paymentId}</code>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isPolling}
                    onClick={() => void pollPaymentConfirmation()}
                  >
                    Check Status
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={isRetrying}
                    disabled={isBlockedStatus}
                    onClick={() => void handleRetryPayment()}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry Payment
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
