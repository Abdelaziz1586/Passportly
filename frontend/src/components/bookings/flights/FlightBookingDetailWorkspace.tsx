'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  AlertTriangle,
  Armchair,
  ArrowLeft,
  ArrowRightLeft,
  CreditCard,
  Plane,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { HoldCountdown } from '@/components/bookings/flights/HoldCountdown';
import { FlightETicketCard } from '@/components/bookings/flights/FlightETicketCard';
import { PolicySnapshotViewer } from '@/components/payments/PolicySnapshotViewer';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorBanner,
  Modal,
  PageLoading,
  Textarea,
  useToast,
} from '@/components/ui';
import {
  getBookingStatusVariant,
  getFlightStatusVariant,
  getPaymentStatusVariant,
} from '@/config/theme';
import {
  cancelFlightBooking,
  formatAirportTimeDisplay,
  formatCabinLabel,
  formatMoney,
  getFlightBookingDetails,
  getFlightCancellationPreview,
  getFlightETicket,
  type ETicketResponse,
  type FlightBookingDetails,
  type FlightCancellationPreview,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { getRefundDetails, type RefundResponse } from '@/lib/api/payments';
import { BookingStatus, BookingType, RefundStatus } from '@/types/enums';

export interface FlightBookingDetailWorkspaceProps {
  bookingId: string;
}

function getRefundVariant(status: RefundStatus | string) {
  switch (status) {
    case RefundStatus.SUCCEEDED:
      return 'success' as const;
    case RefundStatus.PENDING:
      return 'warning' as const;
    case RefundStatus.FAILED:
      return 'danger' as const;
    default:
      return 'neutral' as const;
  }
}

export function FlightBookingDetailWorkspace({ bookingId }: FlightBookingDetailWorkspaceProps) {
  const { toast } = useToast();

  const [booking, setBooking] = React.useState<FlightBookingDetails | null>(null);
  const [eTicket, setETicket] = React.useState<ETicketResponse | null>(null);
  const [refundDetail, setRefundDetail] = React.useState<RefundResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [isRefreshingRefund, setIsRefreshingRefund] = React.useState(false);

  // Cancellation preview & modal
  const [cancelModalOpen, setCancelModalOpen] = React.useState(false);
  const [cancelPreview, setCancelPreview] = React.useState<FlightCancellationPreview | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = React.useState(false);
  const [previewError, setPreviewError] = React.useState<string | null>(null);
  const [cancelReason, setCancelReason] = React.useState('');
  const [isCancelling, setIsCancelling] = React.useState(false);

  const loadBooking = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const details = await getFlightBookingDetails(bookingId);
      setBooking(details);

      if (details.status === BookingStatus.CONFIRMED) {
        try {
          const ticket = await getFlightETicket(bookingId);
          setETicket(ticket);
        } catch {
          setETicket(null);
        }
      } else {
        setETicket(null);
      }

      if (details.refund?.id) {
        try {
          const fullRefund = await getRefundDetails(details.refund.id);
          setRefundDetail(fullRefund);
        } catch {
          setRefundDetail(null);
        }
      } else {
        setRefundDetail(null);
      }
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Unable to load flight booking details.'));
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  React.useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const handleOpenCancelModal = async () => {
    setCancelModalOpen(true);
    setCancelPreview(null);
    setPreviewError(null);
    setCancelReason('');
    setIsLoadingPreview(true);
    try {
      const preview = await getFlightCancellationPreview(bookingId);
      setCancelPreview(preview);
    } catch (err) {
      setPreviewError(
        getErrorMessage(err, 'Unable to compute cancellation refund preview.'),
      );
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelPreview) return;
    setIsCancelling(true);
    setPreviewError(null);
    try {
      const result = await cancelFlightBooking(bookingId, {
        confirm: true,
        ...(cancelReason.trim() ? { reason: cancelReason.trim() } : {}),
        expectedRefundAmount: cancelPreview.refundAmount,
      });
      toast({
        title: 'Flight booking cancelled',
        description:
          result.refundAmount > 0
            ? `Refund of ${formatMoney(result.refundAmount, result.currency)} initiated.`
            : 'Booking cancelled with no refund per airline policy.',
        variant: 'success',
      });
      setCancelModalOpen(false);
      await loadBooking();
    } catch (err) {
      setPreviewError(getErrorMessage(err, 'Could not cancel this booking.'));
    } finally {
      setIsCancelling(false);
    }
  };

  const handleRefreshRefund = async () => {
    const id = refundDetail?.id || booking?.refund?.id;
    if (!id) return;
    setIsRefreshingRefund(true);
    try {
      const latest = await getRefundDetails(id);
      setRefundDetail(latest);
      toast({
        title: 'Refund status refreshed',
        description: `Current status: ${latest.status}`,
        variant: 'info',
      });
    } catch (err) {
      toast({
        title: 'Could not refresh refund',
        description: getErrorMessage(err),
        variant: 'danger',
      });
    } finally {
      setIsRefreshingRefund(false);
    }
  };

  if (isLoading) {
    return <PageLoading message="Loading flight booking details..." />;
  }

  if (loadError || !booking) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to load flight booking"
          message={loadError || 'Booking not found.'}
          onRetry={() => void loadBooking()}
        />
        <Link href="/bookings/flights">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Flight Bookings
          </Button>
        </Link>
      </div>
    );
  }

  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const isPendingPayment = booking.status === BookingStatus.PENDING_PAYMENT;
  const canManageSeats =
    (isConfirmed || (isPendingPayment && booking.passengers.length > 0)) &&
    booking.legs.some((leg) => new Date(leg.departureTime).getTime() > Date.now());
  const canCancelOrChange =
    isConfirmed &&
    booking.legs.length > 0 &&
    new Date(booking.legs[0].departureTime).getTime() > Date.now();

  const displayedRefund = refundDetail || booking.refund;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <Link
            href="/bookings/flights"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Flight Bookings
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              Flight Booking {booking.bookingReference}
            </h1>
            <Badge variant={getBookingStatusVariant(booking.status)}>{booking.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-muted">
            Created {new Date(booking.createdAt).toLocaleString()}
            {booking.confirmedAt
              ? ` • Confirmed ${new Date(booking.confirmedAt).toLocaleString()}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPendingPayment && booking.passengers.length > 0 && (
            <Link href={`/bookings/flight/${encodeURIComponent(booking.id)}/pay`}>
              <Button variant="accent">
                <CreditCard className="h-4 w-4" />
                Complete Payment
              </Button>
            </Link>
          )}
          {canManageSeats && (
            <Link href={`/bookings/flights/${encodeURIComponent(booking.id)}/seat`}>
              <Button variant="outline">
                <Armchair className="h-4 w-4" />
                Select Seats
              </Button>
            </Link>
          )}
          {canCancelOrChange && (
            <Link href={`/bookings/flights/${encodeURIComponent(booking.id)}/change`}>
              <Button variant="outline">
                <ArrowRightLeft className="h-4 w-4" />
                Change Flight
              </Button>
            </Link>
          )}
          {canCancelOrChange && (
            <Button variant="danger" onClick={() => void handleOpenCancelModal()}>
              Cancel Booking
            </Button>
          )}
        </div>
      </div>

      {isPendingPayment && booking.holdExpiresAt && (
        <HoldCountdown
          expiresAt={booking.holdExpiresAt}
          label={`Hold for ${booking.bookingReference} expires in`}
        />
      )}

      {/* Printable E-Ticket for CONFIRMED bookings */}
      {eTicket && <FlightETicketCard ticket={eTicket} />}

      {/* Refund Status Card (if cancelled / refunded) */}
      {displayedRefund && (
        <Card className="space-y-3 border-info-border bg-info-soft/40 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-text">Refund Status</h2>
              <Badge variant={getRefundVariant(displayedRefund.status)}>
                {displayedRefund.status}
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              isLoading={isRefreshingRefund}
              onClick={() => void handleRefreshRefund()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Status
            </Button>
          </div>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-text-muted">Refund Amount</p>
              <p className="font-bold text-text">
                {formatMoney(displayedRefund.amount, displayedRefund.currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Processed At</p>
              <p className="font-medium text-text">
                {displayedRefund.processedAt
                  ? new Date(displayedRefund.processedAt).toLocaleString()
                  : 'Pending Stripe processing'}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Policy Calculation</p>
              <p className="text-xs text-text">
                {displayedRefund.policyCalculationNotes || 'Calculated from booking policy snapshot'}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Legs & Fare Details */}
      <div className="grid gap-6 lg:grid-cols-3 print:hidden">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Plane className="h-4 w-4 text-primary" />
                Flight Legs
              </CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {booking.legs.map((leg) => (
                <div
                  key={`${leg.flightId}-${leg.segment}`}
                  className="rounded-xl border border-border bg-bg p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-text">
                        {leg.airline?.name || 'Airline'} • {leg.flightNumber || 'Flight'}
                      </span>
                      {leg.flightStatus && (
                        <Badge variant={getFlightStatusVariant(leg.flightStatus)}>
                          {leg.flightStatus}
                        </Badge>
                      )}
                    </div>
                    <Badge variant="primary">{formatCabinLabel(leg.cabinClass)}</Badge>
                  </div>
                  <p className="text-sm font-medium text-text">
                    {leg.departureAirport
                      ? `${leg.departureAirport.iataCode} (${leg.departureAirport.name})`
                      : 'Origin'}{' '}
                    →{' '}
                    {leg.arrivalAirport
                      ? `${leg.arrivalAirport.iataCode} (${leg.arrivalAirport.name})`
                      : 'Destination'}
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs text-text-muted">
                    <span>
                      Departs:{' '}
                      {formatAirportTimeDisplay(leg.departureTime, leg.departureAirport?.timezone)}
                    </span>
                    <span>
                      Arrives:{' '}
                      {formatAirportTimeDisplay(leg.arrivalTime, leg.arrivalAirport?.timezone)}
                    </span>
                    {leg.seatNumbers.length > 0 && (
                      <span>Seats: {leg.seatNumbers.join(', ')}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-primary" />
                Passengers ({booking.passengers.length})
              </CardTitle>
            </CardHeader>
            {booking.passengers.length === 0 ? (
              <p className="text-sm text-text-muted">
                No passenger details have been submitted for this hold yet.
              </p>
            ) : (
              <div className="space-y-3">
                {booking.passengers.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-text">
                        {p.firstName} {p.lastName}{' '}
                        <span className="text-xs font-normal text-text-muted">({p.type})</span>
                      </p>
                      <p className="text-xs text-text-muted">
                        Passport: <span className="font-mono">{p.passportNumber}</span>
                        {p.nationality ? ` • ${p.nationality}` : ''}
                        {p.eTicketNumber ? ` • E-Ticket: ${p.eTicketNumber}` : ''}
                      </p>
                    </div>
                    <div className="text-right text-xs text-text-muted">
                      <p>
                        Seats:{' '}
                        <strong className="text-text">
                          {p.seatAssignments.length > 0 ? p.seatAssignments.join(', ') : 'None'}
                        </strong>
                      </p>
                      <p>Extra bags: {p.extraBaggageCount}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {booking.policies && (
            <Card className="space-y-4">
              <CardHeader className="mb-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Stored Policy Snapshot
                </CardTitle>
                <CardDescription>
                  Airline policies locked at the time of booking.
                </CardDescription>
              </CardHeader>
              <PolicySnapshotViewer bookingType={BookingType.FLIGHT} policies={booking.policies} />
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-3">
            <CardHeader className="mb-0">
              <CardTitle className="text-base">Price & Payment Summary</CardTitle>
            </CardHeader>
            <div className="space-y-2 border-t border-border pt-3 text-sm">
              {booking.baseFareTotal !== null && (
                <div className="flex justify-between text-text-muted">
                  <span>Base Fare</span>
                  <span className="text-text">
                    {formatMoney(booking.baseFareTotal, booking.currency)}
                  </span>
                </div>
              )}
              {booking.extraBaggageTotal !== null && booking.extraBaggageTotal > 0 && (
                <div className="flex justify-between text-text-muted">
                  <span>Extra Baggage</span>
                  <span className="text-text">
                    {formatMoney(booking.extraBaggageTotal, booking.currency)}
                  </span>
                </div>
              )}
              {booking.taxesAndFees !== null && booking.taxesAndFees > 0 && (
                <div className="flex justify-between text-text-muted">
                  <span>Taxes & Fees</span>
                  <span className="text-text">
                    {formatMoney(booking.taxesAndFees, booking.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2.5 text-base font-bold text-text">
                <span>Total</span>
                <span className="text-primary">
                  {formatMoney(booking.totalPrice, booking.currency)}
                </span>
              </div>
            </div>

            {booking.payment && (
              <div className="rounded-lg border border-border bg-bg p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text">Payment</span>
                  <Badge variant={getPaymentStatusVariant(booking.payment.status)}>
                    {booking.payment.status}
                  </Badge>
                </div>
                <p className="text-text-muted">
                  Amount: {formatMoney(booking.payment.amount, booking.payment.currency)}
                </p>
                {booking.payment.paidAt && (
                  <p className="text-text-muted">
                    Paid: {new Date(booking.payment.paidAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {booking.cancelledAt && (
              <div className="rounded-lg border border-danger-border bg-danger-soft p-3 text-xs text-danger space-y-1">
                <p className="font-semibold">
                  Cancelled on {new Date(booking.cancelledAt).toLocaleString()}
                </p>
                {booking.cancellationReason && <p>Reason: {booking.cancellationReason}</p>}
              </div>
            )}
          </Card>
        </aside>
      </div>

      {/* Cancellation Preview & Confirmation Modal */}
      <Modal
        open={cancelModalOpen}
        onClose={() => !isCancelling && setCancelModalOpen(false)}
        title="Cancel Flight Booking"
        description={`Review the policy refund calculation for ${booking.bookingReference} before confirming.`}
      >
        <div className="space-y-4">
          <ErrorBanner message={previewError} title="Cancellation issue" />

          {isLoadingPreview ? (
            <p className="py-6 text-center text-sm text-text-muted">
              Calculating refund from stored airline policy snapshot...
            </p>
          ) : cancelPreview ? (
            <>
              <Alert variant="warning" title="This action cannot be undone">
                Cancelling releases your seats immediately and cancels the entire booking.
              </Alert>

              <div className="rounded-xl border border-border bg-bg p-4 text-sm space-y-2">
                <div className="flex justify-between text-text-muted">
                  <span>Days until departure</span>
                  <span className="font-semibold text-text">{cancelPreview.daysRemaining} day(s)</span>
                </div>
                <div className="flex justify-between text-text-muted">
                  <span>Applicable Refund Tier</span>
                  <span className="font-semibold text-text">
                    {cancelPreview.tierApplied
                      ? `${cancelPreview.tierApplied.daysBeforeDeparture}+ days → ${cancelPreview.tierApplied.refundPercentage}%`
                      : 'No refundable tier (0%)'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-text">
                  <span>Estimated Refund</span>
                  <span className="text-primary">
                    {formatMoney(cancelPreview.refundAmount, cancelPreview.currency)} (
                    {cancelPreview.refundPercentage}%)
                  </span>
                </div>
                <p className="pt-1 text-xs text-text-muted">
                  {cancelPreview.policyCalculationNotes}
                </p>
              </div>

              <Textarea
                label="Cancellation Reason (Optional)"
                rows={2}
                maxLength={300}
                placeholder="Change of travel plans..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  disabled={isCancelling}
                  onClick={() => setCancelModalOpen(false)}
                >
                  Keep Booking
                </Button>
                <Button
                  variant="danger"
                  isLoading={isCancelling}
                  onClick={() => void handleConfirmCancel()}
                >
                  <AlertTriangle className="h-4 w-4" />
                  Confirm Cancellation
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
