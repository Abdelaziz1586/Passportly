'use client';

import { Building2, Calendar, Plane, User as UserIcon } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import { getBookingStatusVariant } from '@/config/theme';
import {
  formatBookingDateOnly,
  formatBookingDateTime,
  formatBookingMoney,
  getBookingUserDisplay,
} from '@/lib/api/admin-bookings';
import { AdminBookingItem } from '@/types/admin-bookings';
import { BookingType } from '@/types/enums';

export interface AdminBookingDetailModalProps {
  booking: AdminBookingItem | null;
  onClose: () => void;
}

export function AdminBookingDetailModal({
  booking,
  onClose,
}: AdminBookingDetailModalProps) {
  if (!booking) return null;

  const user = getBookingUserDisplay(booking.user);
  const details = booking.details;

  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title={`Booking ${booking.bookingReference}`}
      description="Platform booking details and audit metadata"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">
              {booking.bookingType === BookingType.FLIGHT ? (
                <Plane className="h-3 w-3" />
              ) : (
                <Building2 className="h-3 w-3" />
              )}
              {booking.bookingType === BookingType.FLIGHT ? 'Flight Booking' : 'Hotel Booking'}
            </Badge>
            <Badge variant={getBookingStatusVariant(booking.status)}>{booking.status}</Badge>
          </div>
          <span className="text-lg font-bold text-text">
            {formatBookingMoney(booking.totalPrice, booking.currency)}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-lg border border-border p-3 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-text">
              <UserIcon className="h-3.5 w-3.5 text-primary" />
              Traveler
            </p>
            <p className="text-sm font-medium text-text">{user.name}</p>
            {user.email && <p className="text-text-muted">{user.email}</p>}
            <p className="font-mono text-text-subtle">User ID: {user.id}</p>
          </div>

          <div className="space-y-1.5 rounded-lg border border-border p-3 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-text">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Lifecycle Timestamps
            </p>
            <p className="text-text-muted">Created: {formatBookingDateTime(booking.createdAt)}</p>
            {booking.confirmedAt && (
              <p className="text-success">Confirmed: {formatBookingDateTime(booking.confirmedAt)}</p>
            )}
            {booking.cancelledAt && (
              <p className="text-danger">Cancelled: {formatBookingDateTime(booking.cancelledAt)}</p>
            )}
            {details?.holdExpiresAt && (
              <p className="text-warning">
                Hold expires: {formatBookingDateTime(details.holdExpiresAt)}
              </p>
            )}
          </div>
        </div>

        {booking.bookingType === BookingType.FLIGHT && details && (
          <div className="space-y-2 rounded-lg border border-border p-3 text-xs">
            <p className="font-semibold text-text">Flight Reservation Details</p>
            <div className="flex flex-wrap gap-3 text-text-muted">
              {details.tripType && <span>Trip Type: {details.tripType.replace(/_/g, ' ')}</span>}
              {details.passengerCounts && (
                <span>
                  Passengers: {details.passengerCounts.adults ?? 0} Adult(s),{' '}
                  {details.passengerCounts.children ?? 0} Child(ren),{' '}
                  {details.passengerCounts.infants ?? 0} Infant(s)
                </span>
              )}
            </div>
            {Array.isArray(details.legs) && details.legs.length > 0 && (
              <div className="mt-2 space-y-2">
                {details.legs.map((leg, idx) => {
                  const flightObj =
                    typeof leg.flight === 'object' && leg.flight !== null ? leg.flight : null;
                  return (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-muted/60 px-3 py-2"
                    >
                      <div>
                        <p className="font-semibold text-text">
                          Leg {idx + 1}: {flightObj?.flightNumber || String(leg.flight || 'Flight')}
                        </p>
                        {flightObj?.departureTime && (
                          <p className="text-text-muted">
                            Departs {formatBookingDateTime(flightObj.departureTime)} → Arrives{' '}
                            {formatBookingDateTime(flightObj.arrivalTime)}
                          </p>
                        )}
                      </div>
                      {leg.cabinClass && <Badge variant="neutral">{String(leg.cabinClass)}</Badge>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {booking.bookingType === BookingType.HOTEL && details && (
          <div className="space-y-2 rounded-lg border border-border p-3 text-xs">
            <p className="font-semibold text-text">Hotel Reservation Details</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-text-muted">
              {typeof details.hotel === 'object' && details.hotel !== null && (
                <span>
                  Hotel: <span className="font-medium text-text">{details.hotel.name}</span>
                  {details.hotel.cityName ? ` (${details.hotel.cityName})` : ''}
                </span>
              )}
              <span>Check-in: {formatBookingDateOnly(details.checkInDate)}</span>
              <span>Check-out: {formatBookingDateOnly(details.checkOutDate)}</span>
              {typeof details.nights === 'number' && <span>Nights: {details.nights}</span>}
              {typeof details.guestCount === 'number' && <span>Guests: {details.guestCount}</span>}
            </div>
            {Array.isArray(details.rooms) && details.rooms.length > 0 && (
              <p className="text-text-muted">
                Selected room groups: {details.rooms.length}
              </p>
            )}
          </div>
        )}

        {(details?.cancellationReason || typeof details?.refundAmount === 'number') && (
          <div className="space-y-1 rounded-lg border border-danger-border bg-danger-soft p-3 text-xs text-danger">
            {details.cancellationReason && (
              <p>
                <span className="font-semibold">Cancellation Reason:</span>{' '}
                {details.cancellationReason}
              </p>
            )}
            {typeof details.refundAmount === 'number' && (
              <p>
                <span className="font-semibold">Refund Amount:</span>{' '}
                {formatBookingMoney(details.refundAmount, booking.currency)}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 text-xs text-text-subtle">
          <span className="font-mono">Booking ID: {booking.id}</span>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
