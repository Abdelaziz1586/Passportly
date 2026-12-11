'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { HoldCountdown } from '@/components/bookings/flights/HoldCountdown';
import { StripeCheckoutForm } from '@/components/payments/StripeCheckoutForm';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  ErrorBanner,
  Input,
  PageLoading,
  useToast,
} from '@/components/ui';
import {
  confirmFlightChange,
  formatCabinLabel,
  formatMoney,
  getFlightBookingDetails,
  previewFlightChange,
  searchReplacementFlights,
  type ChangedLegInput,
  type ChangeFlightResponse,
  type ChangeQuoteResponse,
  type FlightBookingDetails,
  type ReplacementFlightCandidate,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { getPaymentDetails } from '@/lib/api/payments';
import { BookingStatus, PaymentStatus } from '@/types/enums';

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

export interface ChangeFlightWorkspaceProps {
  bookingId: string;
}

export function ChangeFlightWorkspace({ bookingId }: ChangeFlightWorkspaceProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [booking, setBooking] = React.useState<FlightBookingDetails | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Per-leg replacement selection (legIndex -> flightId)
  const [selectedReplacement, setSelectedReplacement] = React.useState<Record<number, string>>({});
  const [searchDateByLeg, setSearchDateByLeg] = React.useState<Record<number, string>>({});
  const [candidatesByLeg, setCandidatesByLeg] = React.useState<
    Record<number, ReplacementFlightCandidate[]>
  >({});
  const [searchingLeg, setSearchingLeg] = React.useState<number | null>(null);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  // Preview & confirm
  const [quote, setQuote] = React.useState<ChangeQuoteResponse | null>(null);
  const [isPreviewing, setIsPreviewing] = React.useState(false);
  const [previewError, setPreviewError] = React.useState<string | null>(null);
  const [acceptPolicies, setAcceptPolicies] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [isConfirming, setIsConfirming] = React.useState(false);
  const [changeResult, setChangeResult] = React.useState<ChangeFlightResponse | null>(null);
  const [isPollingPayment, setIsPollingPayment] = React.useState(false);

  const loadBooking = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const details = await getFlightBookingDetails(bookingId);
      setBooking(details);
      const initialDates: Record<number, string> = {};
      details.legs.forEach((leg, idx) => {
        const d = new Date(leg.departureTime);
        if (!Number.isNaN(d.getTime())) {
          initialDates[idx] = d.toISOString().slice(0, 10);
        }
      });
      setSearchDateByLeg(initialDates);
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Unable to load booking for flight change.'));
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  React.useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const handleSearchLeg = async (legIndex: number) => {
    if (!booking) return;
    const leg = booking.legs[legIndex];
    const date = searchDateByLeg[legIndex];
    if (!leg?.departureAirport?.iataCode || !leg?.arrivalAirport?.iataCode || !date) {
      setSearchError('Select a departure date to search replacement flights.');
      return;
    }

    setSearchingLeg(legIndex);
    setSearchError(null);
    try {
      const results = await searchReplacementFlights({
        origin: leg.departureAirport.iataCode,
        destination: leg.arrivalAirport.iataCode,
        departureDate: date,
        cabinClass: leg.cabinClass,
        adults: booking.passengerCounts.adults,
        children: booking.passengerCounts.children,
        infants: booking.passengerCounts.infants,
      });
      const filtered = results.filter((c) => c.id !== leg.flightId);
      setCandidatesByLeg((prev) => ({ ...prev, [legIndex]: filtered }));
      if (filtered.length === 0) {
        setSearchError(
          `No alternate ${formatCabinLabel(leg.cabinClass)} flights found on ${date} for ${leg.departureAirport.iataCode} → ${leg.arrivalAirport.iataCode}.`,
        );
      }
    } catch (err) {
      setSearchError(getErrorMessage(err, 'Unable to search replacement flights.'));
    } finally {
      setSearchingLeg(null);
    }
  };

  const buildLegsPayload = (): ChangedLegInput[] => {
    return Object.entries(selectedReplacement)
      .filter(([, flightId]) => flightId.trim().length > 0)
      .map(([legIndex, flightId]) => ({
        legIndex: Number(legIndex),
        flightId: flightId.trim(),
      }));
  };

  const handlePreview = async () => {
    const legs = buildLegsPayload();
    if (legs.length === 0) {
      setPreviewError('Select or enter at least one replacement flight first.');
      return;
    }
    setIsPreviewing(true);
    setPreviewError(null);
    setQuote(null);
    setAcceptPolicies(false);
    try {
      const res = await previewFlightChange(bookingId, legs);
      setQuote(res);
    } catch (err) {
      setPreviewError(
        getErrorMessage(
          err,
          'Could not preview flight change. Verify the replacement flight matches the same route and cabin.',
        ),
      );
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirmChange = async () => {
    if (!quote || !acceptPolicies) return;
    const legs = buildLegsPayload();
    setIsConfirming(true);
    setPreviewError(null);
    try {
      const res = await confirmFlightChange(bookingId, {
        legs,
        acceptPolicies: true,
        expectedDifference: quote.difference,
      });
      setChangeResult(res);
      setConfirmOpen(false);

      if (res.changeStatus === 'APPLIED') {
        toast({
          title: 'Flight changed successfully!',
          description:
            res.refund && res.refund.amount > 0
              ? `Refund of ${formatMoney(res.refund.amount, res.refund.currency)} initiated.`
              : 'Your booking has been updated with the new flight(s).',
          variant: 'success',
        });
      } else {
        toast({
          title: 'Pay fare difference to finalize change',
          description: 'Complete Stripe payment within 10 minutes to apply your new flight.',
          variant: 'info',
        });
      }
    } catch (err) {
      setPreviewError(getErrorMessage(err, 'Could not apply flight change.'));
      setConfirmOpen(false);
    } finally {
      setIsConfirming(false);
    }
  };

  const pollChangePayment = React.useCallback(async () => {
    const paymentId = changeResult?.payment?.paymentId;
    if (!paymentId) return;
    setIsPollingPayment(true);
    for (let attempt = 0; attempt < 12; attempt += 1) {
      try {
        const latest = await getPaymentDetails(paymentId);
        if (latest.status === PaymentStatus.SUCCEEDED) {
          toast({
            title: 'Fare difference paid — flight change applied!',
            description: 'Redirecting back to your updated flight booking.',
            variant: 'success',
          });
          setIsPollingPayment(false);
          router.push(`/bookings/flights/${encodeURIComponent(bookingId)}`);
          return;
        }
        if (latest.status === PaymentStatus.FAILED || latest.status === PaymentStatus.CANCELLED) {
          setPreviewError(latest.failureReason || 'Fare difference payment failed.');
          setIsPollingPayment(false);
          return;
        }
      } catch (err) {
        setPreviewError(getErrorMessage(err, 'Could not verify fare difference payment.'));
        setIsPollingPayment(false);
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
    }
    setIsPollingPayment(false);
  }, [changeResult, bookingId, router, toast]);

  if (isLoading) {
    return <PageLoading message="Loading booking details for flight change..." />;
  }

  if (loadError || !booking) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to load flight change workspace"
          message={loadError || 'Booking not found.'}
          onRetry={() => void loadBooking()}
        />
        <Link href={`/bookings/flights/${encodeURIComponent(bookingId)}`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Flight Booking
          </Button>
        </Link>
      </div>
    );
  }

  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const stripePromise = getStripePromise();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/bookings/flights/${encodeURIComponent(bookingId)}`}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Booking {booking.bookingReference}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">Change Flight</h1>
          <p className="mt-1 text-sm text-text-muted">
            Switch one or both legs to another flight on the same route and cabin class, preview the
            exact fare difference, and confirm.
          </p>
        </div>
        <Badge variant="primary">Current Total: {formatMoney(booking.totalPrice, booking.currency)}</Badge>
      </div>

      {!isConfirmed && (
        <Alert variant="warning" title="Only CONFIRMED bookings can be changed">
          This booking is currently <strong>{booking.status}</strong> and cannot be modified.
        </Alert>
      )}

      <ErrorBanner message={searchError} title="Flight search notice" />
      <ErrorBanner message={previewError} title="Flight change issue" />

      {/* Applied or Pending Payment Outcome */}
      {changeResult && changeResult.changeStatus === 'APPLIED' && (
        <Card className="space-y-4 border-success-border bg-success-soft/50">
          <div className="flex items-center gap-2 text-success">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-lg font-bold">Flight Change Applied</h2>
          </div>
          <p className="text-sm text-text">
            Your booking <strong>{changeResult.bookingReference}</strong> now uses the updated
            flight(s). New booking total:{' '}
            <strong>{formatMoney(changeResult.newTotal, changeResult.currency)}</strong>.
          </p>
          {changeResult.refund && (
            <p className="text-sm text-text-muted">
              Fare reduction refund of{' '}
              <strong className="text-text">
                {formatMoney(changeResult.refund.amount, changeResult.refund.currency)}
              </strong>{' '}
              has been initiated (Status: {changeResult.refund.status}).
            </p>
          )}
          <Link href={`/bookings/flights/${encodeURIComponent(bookingId)}`}>
            <Button variant="primary">View Updated Booking & E-Ticket</Button>
          </Link>
        </Card>
      )}

      {changeResult && changeResult.changeStatus === 'PENDING_PAYMENT' && changeResult.payment && (
        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <CardTitle>Complete Fare Difference Payment</CardTitle>
            <CardDescription>
              Your original flights remain intact until Stripe confirms the fare difference of{' '}
              {formatMoney(changeResult.payment.amount, changeResult.payment.currency)}.
            </CardDescription>
          </CardHeader>

          <HoldCountdown
            expiresAt={changeResult.payment.expiresAt}
            label="Change offer expires in"
          />

          {!stripePromise ? (
            <Alert variant="warning" title="Stripe publishable key not configured">
              Configure <code>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> in{' '}
              <code>frontend/.env.local</code> to pay the fare difference via Stripe Elements.
            </Alert>
          ) : (
            <Elements
              key={changeResult.payment.clientSecret}
              stripe={stripePromise}
              options={{
                clientSecret: changeResult.payment.clientSecret,
                appearance: { theme: 'stripe' },
              }}
            >
              <StripeCheckoutForm
                amount={changeResult.payment.amount}
                currency={changeResult.payment.currency}
                disabled={isPollingPayment}
                onPaymentSubmitted={pollChangePayment}
                onStripeError={(msg) => setPreviewError(msg)}
              />
            </Elements>
          )}
        </Card>
      )}

      {/* Leg Selection & Search */}
      {isConfirmed && !changeResult && (
        <>
          <div className="space-y-4">
            {booking.legs.map((leg, idx) => {
              const candidates = candidatesByLeg[idx] || [];
              const chosenId = selectedReplacement[idx] || '';

              return (
                <Card key={`${leg.flightId}-${idx}`} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <h2 className="text-base font-semibold text-text">
                        {idx === 0 ? 'Outbound Leg' : 'Return Leg'}:{' '}
                        {leg.departureAirport?.iataCode || 'ORG'} →{' '}
                        {leg.arrivalAirport?.iataCode || 'DST'}
                      </h2>
                      <p className="text-xs text-text-muted">
                        Current: {leg.airline?.name} {leg.flightNumber} •{' '}
                        {new Date(leg.departureTime).toLocaleString()} •{' '}
                        {formatCabinLabel(leg.cabinClass)}
                      </p>
                    </div>
                    {chosenId && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedReplacement((prev) => {
                            const next = { ...prev };
                            delete next[idx];
                            return next;
                          });
                          setQuote(null);
                        }}
                      >
                        Clear Selection
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      label="Search New Date"
                      type="date"
                      value={searchDateByLeg[idx] || ''}
                      onChange={(e) =>
                        setSearchDateByLeg((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                    />
                    <div className="flex items-end">
                      <Button
                        variant="outline"
                        fullWidth
                        isLoading={searchingLeg === idx}
                        onClick={() => void handleSearchLeg(idx)}
                      >
                        <Search className="h-4 w-4" />
                        Find Flights
                      </Button>
                    </div>
                    <Input
                      label="Or Enter Replacement Flight ID"
                      placeholder="Mongo ObjectId"
                      value={chosenId}
                      onChange={(e) => {
                        setSelectedReplacement((prev) => ({ ...prev, [idx]: e.target.value }));
                        setQuote(null);
                      }}
                    />
                  </div>

                  {candidates.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-text-muted">
                        Matching Replacement Flights
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {candidates.map((cand) => {
                          const selected = chosenId === cand.id;
                          return (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => {
                                setSelectedReplacement((prev) => ({ ...prev, [idx]: cand.id }));
                                setQuote(null);
                              }}
                              className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                                selected
                                  ? 'border-primary bg-primary-soft text-primary'
                                  : 'border-border bg-bg text-text hover:border-border-strong'
                              }`}
                            >
                              <div>
                                <p className="font-semibold">
                                  {cand.airlineName} ({cand.flightNumber})
                                </p>
                                <p className="text-text-muted">Departs: {cand.departureTime}</p>
                              </div>
                              <span className="font-bold">
                                {cand.price !== null
                                  ? formatMoney(cand.price, cand.currency)
                                  : 'Select'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button
              variant="primary"
              size="lg"
              isLoading={isPreviewing}
              disabled={buildLegsPayload().length === 0}
              onClick={() => void handlePreview()}
            >
              <ArrowRightLeft className="h-4 w-4" />
              Preview Fare Difference
            </Button>
          </div>

          {/* Quote Preview */}
          {quote && (
            <Card className="space-y-5 border-primary/30">
              <CardHeader className="mb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">Flight Change Quote Preview</CardTitle>
                  <Badge
                    variant={
                      quote.outcome === 'PAY_DIFFERENCE'
                        ? 'warning'
                        : quote.outcome === 'REFUND_DIFFERENCE'
                          ? 'success'
                          : 'info'
                    }
                  >
                    {quote.outcome.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </CardHeader>

              <div className="grid gap-4 rounded-xl border border-border bg-bg p-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-text-muted">Current Total</p>
                  <p className="font-semibold text-text">
                    {formatMoney(quote.currentTotal, quote.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">New Total</p>
                  <p className="font-semibold text-text">
                    {formatMoney(quote.newTotal, quote.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-muted">Fare Difference</p>
                  <p
                    className={`text-base font-bold ${
                      quote.difference > 0
                        ? 'text-accent'
                        : quote.difference < 0
                          ? 'text-success'
                          : 'text-primary'
                    }`}
                  >
                    {quote.difference > 0 ? '+' : ''}
                    {formatMoney(quote.difference, quote.currency)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {quote.legs.map((leg) => (
                  <div
                    key={leg.legIndex}
                    className="rounded-lg border border-border bg-bg p-3.5 text-xs space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-text">
                        Leg {leg.legIndex + 1}: {leg.from.flightNumber} → {leg.to.flightNumber} (
                        {leg.newAirline})
                      </span>
                      <span className="font-semibold text-primary">
                        New Leg Fare: {formatMoney(leg.newFare, quote.currency)}
                      </span>
                    </div>
                    <p className="text-text-muted">
                      New Departure: {new Date(leg.to.departureTime).toLocaleString()} • Extra bag
                      fee: {formatMoney(leg.newExtraBagFee, quote.currency)}
                    </p>
                    <div className="space-y-0.5 text-text-muted">
                      <p className="flex items-center gap-1 font-semibold text-text">
                        <ShieldAlert className="h-3.5 w-3.5 text-accent" />
                        New Cancellation Tiers:
                      </p>
                      {leg.newCancellationTiers.length > 0 ? (
                        leg.newCancellationTiers.map((t, i) => (
                          <p key={i}>
                            {t.daysBeforeDeparture}+ days before departure → {t.refundPercentage}%
                            refund
                          </p>
                        ))
                      ) : (
                        <p>Non-refundable</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <label className="flex items-start gap-3 text-sm text-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptPolicies}
                  onChange={(e) => setAcceptPolicies(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                />
                <span>
                  I accept the new airline&apos;s baggage and cancellation policies shown above.
                </span>
              </label>

              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!acceptPolicies}
                  onClick={() => setConfirmOpen(true)}
                >
                  Confirm Flight Change
                </Button>
              </div>
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => !isConfirming && setConfirmOpen(false)}
        onConfirm={handleConfirmChange}
        title="Confirm Flight Change"
        description={
          quote
            ? quote.difference > 0
              ? `Proceeding will create a 10-minute payment session for the fare difference of ${formatMoney(quote.difference, quote.currency)}. Your current flights remain unchanged until payment succeeds.`
              : quote.difference < 0
                ? `Proceeding will swap your flight immediately and issue a refund of ${formatMoney(Math.abs(quote.difference), quote.currency)}.`
                : 'Proceeding will swap your flight immediately with no fare difference.'
            : 'Confirm your flight change.'
        }
        confirmLabel="Yes, Change Flight"
        variant="primary"
        isLoading={isConfirming}
      />
    </div>
  );
}
