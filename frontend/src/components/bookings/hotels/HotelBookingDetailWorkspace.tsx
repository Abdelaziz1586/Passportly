'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  Building2,
  Calendar,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Star,
  User,
} from 'lucide-react';
import { HoldCountdown } from '@/components/bookings/flights/HoldCountdown';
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
import { getBookingStatusVariant, getPaymentStatusVariant } from '@/config/theme';
import {
  cancelHotelBooking,
  formatMoney,
  getHotelBookingDetails,
  getHotelCancellationPreview,
  type HotelBookingDetails,
  type HotelCancellationPreview,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { getRefundDetails, type RefundResponse } from '@/lib/api/payments';
import { BookingStatus, BookingType, RefundStatus } from '@/types/enums';

export interface HotelBookingDetailWorkspaceProps {
  bookingId: string;
}

function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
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

export function HotelBookingDetailWorkspace({ bookingId }: HotelBookingDetailWorkspaceProps) {
  const { toast } = useToast();

  const [booking, setBooking] = React.useState<HotelBookingDetails | null>(null);
  const [refundDetail, setRefundDetail] = React.useState<RefundResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [isRefreshingRefund, setIsRefreshingRefund] = React.useState(false);

  const [cancelModalOpen, setCancelModalOpen] = React.useState(false);
  const [cancelPreview, setCancelPreview] = React.useState<HotelCancellationPreview | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = React.useState(false);
  const [previewError, setPreviewError] = React.useState<string | null>(null);
  const [cancelReason, setCancelReason] = React.useState('');
  const [isCancelling, setIsCancelling] = React.useState(false);

  const loadBooking = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const details = await getHotelBookingDetails(bookingId);
      setBooking(details);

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
      setLoadError(getErrorMessage(err, 'Unable to load hotel reservation details.'));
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
      const preview = await getHotelCancellationPreview(bookingId);
      setCancelPreview(preview);
    } catch (err) {
      setPreviewError(
        getErrorMessage(err, 'Unable to calculate cancellation refund preview.'),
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
      const result = await cancelHotelBooking(bookingId, {
        confirm: true,
        ...(cancelReason.trim() ? { reason: cancelReason.trim() } : {}),
        expectedRefundAmount: cancelPreview.refundAmount,
      });
      toast({
        title: 'Hotel reservation cancelled',
        description:
          result.refundAmount > 0
            ? `Refund of ${formatMoney(result.refundAmount, result.currency)} initiated.`
            : 'Reservation cancelled with no refund per hotel policy.',
        variant: 'success',
      });
      setCancelModalOpen(false);
      await loadBooking();
    } catch (err) {
      setPreviewError(getErrorMessage(err, 'Could not cancel this reservation.'));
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
    return <PageLoading message="Loading hotel reservation details..." />;
  }

  if (loadError || !booking) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to load hotel reservation"
          message={loadError || 'Reservation not found.'}
          onRetry={() => void loadBooking()}
        />
        <Link href="/bookings/hotels">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Hotel Bookings
          </Button>
        </Link>
      </div>
    );
  }

  const isPendingPayment = booking.status === BookingStatus.PENDING_PAYMENT;
  const canReview =
    booking.status === BookingStatus.COMPLETED ||
    (booking.status === BookingStatus.CONFIRMED &&
      new Date(booking.checkOutDate).getTime() <= Date.now());
  const canCancel =
    booking.status === BookingStatus.CONFIRMED &&
    new Date(booking.checkInDate).getTime() > Date.now();
  const reviewHref = `/hotels/${encodeURIComponent(booking.hotelId)}/review?bookingId=${encodeURIComponent(booking.id)}`;
  const displayedRefund = refundDetail || booking.refund;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/bookings/hotels"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Hotel Bookings
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text">
              {booking.hotelName || 'Hotel Reservation'}
            </h1>
            <Badge variant={getBookingStatusVariant(booking.status)}>{booking.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-text-muted">
            Reference:{' '}
            <span className="font-mono font-semibold text-text">{booking.bookingReference}</span> •
            Created {new Date(booking.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPendingPayment && (
            <Link href={`/bookings/hotel/${encodeURIComponent(booking.id)}/pay`}>
              <Button variant="accent">
                <CreditCard className="h-4 w-4" />
                Complete Payment
              </Button>
            </Link>
          )}
          {canReview && (
            <Link href={reviewHref}>
              <Button variant="accent">
                <Star className="h-4 w-4" />
                Write a Stay Review
              </Button>
            </Link>
          )}
          {canCancel && (
            <Button variant="danger" onClick={() => void handleOpenCancelModal()}>
              Cancel Reservation
            </Button>
          )}
        </div>
      </div>

      {isPendingPayment && booking.holdExpiresAt && (
        <HoldCountdown
          expiresAt={booking.holdExpiresAt}
          label={`Room hold for ${booking.bookingReference} expires in`}
        />
      )}

      {canReview && (
        <Alert variant="success" title="Stay completed — share your feedback!">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>Help fellow travelers by rating your stay at {booking.hotelName || 'this hotel'}.</p>
            <Link href={reviewHref}>
              <Button variant="primary" size="sm">
                <Star className="h-4 w-4" />
                Leave a Review
              </Button>
            </Link>
          </div>
        </Alert>
      )}

      {displayedRefund && (
        <Card className="space-y-3 border-info-border bg-info-soft/40">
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
                {displayedRefund.policyCalculationNotes ||
                  'Calculated from stored hotel cancellation tiers'}
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="h-4 w-4 text-primary" />
                Stay Details
              </CardTitle>
            </CardHeader>
            <div className="grid gap-4 rounded-xl border border-border bg-bg p-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-text-muted">Check-in</p>
                <p className="font-semibold text-text">{formatUtcDate(booking.checkInDate)}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Check-out</p>
                <p className="font-semibold text-text">{formatUtcDate(booking.checkOutDate)}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted">Duration & Guests</p>
                <p className="font-semibold text-text">
                  {booking.nights} night{booking.nights !== 1 ? 's' : ''} • {booking.guestCount}{' '}
                  guest{booking.guestCount !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          </Card>

          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <BedDouble className="h-4 w-4 text-primary" />
                Reserved Rooms ({booking.rooms.length})
              </CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {booking.rooms.map((room, idx) => (
                <div
                  key={`${room.roomId}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg p-3.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-text">{room.roomName}</p>
                    <p className="text-xs text-text-muted">
                      {room.adults} adult{room.adults !== 1 ? 's' : ''}
                      {room.childrenAges.length > 0
                        ? `, ${room.childrenAges.length} child${room.childrenAges.length !== 1 ? 'ren' : ''} (ages ${room.childrenAges.join(', ')})`
                        : ''}
                      {room.averagePricePerNight !== null
                        ? ` • ${formatMoney(room.averagePricePerNight, booking.currency)}/night avg × ${room.nights} nights`
                        : ''}
                    </p>
                  </div>
                  {room.subtotal !== null && (
                    <span className="font-semibold text-text">
                      {formatMoney(room.subtotal, booking.currency)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-primary" />
                Primary Guest Information
              </CardTitle>
            </CardHeader>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-text-muted">Name</p>
                <p className="font-medium text-text">{booking.primaryGuestName}</p>
              </div>
              {booking.primaryGuestEmail && (
                <div>
                  <p className="text-xs text-text-muted">Email</p>
                  <p className="font-medium text-text">{booking.primaryGuestEmail}</p>
                </div>
              )}
              {booking.primaryGuestPhone && (
                <div>
                  <p className="text-xs text-text-muted">Phone</p>
                  <p className="font-medium text-text">{booking.primaryGuestPhone}</p>
                </div>
              )}
            </div>
            {booking.specialRequests && (
              <div className="rounded-lg border border-border bg-bg p-3 text-xs text-text-muted">
                <p className="mb-1 font-semibold text-text">Special Requests</p>
                <p className="whitespace-pre-line">{booking.specialRequests}</p>
              </div>
            )}
          </Card>

          {booking.policies && (
            <Card className="space-y-4">
              <CardHeader className="mb-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Stored Hotel Policy Snapshot
                </CardTitle>
                <CardDescription>
                  Hotel policies captured when your reservation was created.
                </CardDescription>
              </CardHeader>
              <PolicySnapshotViewer bookingType={BookingType.HOTEL} policies={booking.policies} />
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-primary" />
                Payment Summary
              </CardTitle>
            </CardHeader>

            <div className="space-y-2 border-t border-border pt-3 text-sm">
              <div className="flex justify-between text-text-muted">
                <span>Rooms</span>
                <span className="text-text">{booking.rooms.length}</span>
              </div>
              <div className="flex justify-between text-text-muted">
                <span>Nights</span>
                <span className="text-text">{booking.nights}</span>
              </div>
              {booking.totalPrice !== null && (
                <div className="flex justify-between border-t border-border pt-2.5 text-base font-bold text-text">
                  <span>Total</span>
                  <span className="text-primary">
                    {formatMoney(booking.totalPrice, booking.currency)}
                  </span>
                </div>
              )}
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

            <Link href={`/hotels/${encodeURIComponent(booking.hotelId)}`} className="block">
              <Button variant="outline" fullWidth size="sm">
                View Hotel Page
              </Button>
            </Link>
          </Card>
        </aside>
      </div>

      {/* Cancellation Preview & Confirmation Modal */}
      <Modal
        open={cancelModalOpen}
        onClose={() => !isCancelling && setCancelModalOpen(false)}
        title="Cancel Hotel Reservation"
        description={`Review the policy refund preview for ${booking.bookingReference} before confirming.`}
      >
        <div className="space-y-4">
          <ErrorBanner message={previewError} title="Cancellation issue" />

          {isLoadingPreview ? (
            <p className="py-6 text-center text-sm text-text-muted">
              Calculating refund from stored hotel cancellation policy...
            </p>
          ) : cancelPreview ? (
            <>
              <Alert variant="warning" title="Full reservation cancellation">
                Cancelling releases all rooms in this reservation immediately. Partial room
                cancellation is not supported.
              </Alert>

              <div className="rounded-xl border border-border bg-bg p-4 text-sm space-y-2">
                <div className="flex justify-between text-text-muted">
                  <span>Days until check-in</span>
                  <span className="font-semibold text-text">
                    {cancelPreview.daysRemaining} day(s)
                  </span>
                </div>
                <div className="flex justify-between text-text-muted">
                  <span>Applicable Refund Tier</span>
                  <span className="font-semibold text-text">
                    {cancelPreview.tierApplied
                      ? `${cancelPreview.tierApplied.daysBeforeCheckIn}+ days → ${cancelPreview.tierApplied.refundPercentage}%`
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
                  Keep Reservation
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
