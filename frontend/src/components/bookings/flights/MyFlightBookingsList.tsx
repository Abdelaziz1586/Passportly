'use client';

import Link from 'next/link';
import * as React from 'react';
import { ArrowRight, Calendar, CreditCard, Plane, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Pagination,
  Select,
  SkeletonCard,
} from '@/components/ui';
import { getBookingStatusVariant } from '@/config/theme';
import {
  formatCabinLabel,
  formatMoney,
  formatUtcDateTime,
  listFlightBookings,
  type FlightBookingListItem,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { BookingStatus, TripType } from '@/types/enums';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: BookingStatus.CONFIRMED, label: 'Confirmed' },
  { value: BookingStatus.PENDING_PAYMENT, label: 'Pending Payment' },
  { value: BookingStatus.COMPLETED, label: 'Completed' },
  { value: BookingStatus.CANCELLED, label: 'Cancelled' },
  { value: BookingStatus.EXPIRED, label: 'Expired' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest First' },
  { value: 'departureDate:asc', label: 'Soonest Departure' },
  { value: 'departureDate:desc', label: 'Latest Departure' },
  { value: 'totalPrice:desc', label: 'Highest Total' },
  { value: 'totalPrice:asc', label: 'Lowest Total' },
];

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export function MyFlightBookingsList() {
  const [bookings, setBookings] = React.useState<FlightBookingListItem[]>([]);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [statusFilter, setStatusFilter] = React.useState('');
  const [sortValue, setSortValue] = React.useState('createdAt:desc');
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadBookings = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sortBy, sortOrder] = sortValue.split(':') as [
        'createdAt' | 'departureDate' | 'totalPrice',
        'asc' | 'desc',
      ];
      const res = await listFlightBookings({
        page,
        limit: 10,
        ...(statusFilter ? { status: statusFilter } : {}),
        sortBy,
        sortOrder,
      });
      setBookings(res.data);
      setTotalPages(res.meta.totalPages || 1);
      setTotal(res.meta.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your flight bookings.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, sortValue]);

  React.useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">My Flight Bookings</h1>
          <p className="mt-1 text-sm text-text-muted">
            View booking confirmations, printable e-tickets, seat assignments, flight changes, and
            refund statuses.
          </p>
        </div>
        <Link href="/flights">
          <Button variant="primary">
            <Plane className="h-4 w-4" />
            Search Flights
          </Button>
        </Link>
      </div>

      <Card className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Select
          label="Filter by Status"
          value={statusFilter}
          options={STATUS_OPTIONS}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Sort By"
          value={sortValue}
          options={SORT_OPTIONS}
          onChange={(e) => {
            setSortValue(e.target.value);
            setPage(1);
          }}
        />
        <div className="flex items-end">
          <p className="text-sm text-text-muted pb-2.5">
            Showing <strong className="text-text">{bookings.length}</strong> of{' '}
            <strong className="text-text">{total}</strong> booking{total !== 1 ? 's' : ''}
          </p>
        </div>
      </Card>

      <ErrorBanner
        message={error}
        title="Could not load flight bookings"
        onRetry={() => void loadBookings()}
      />

      {isLoading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="No flight bookings found"
          description={
            statusFilter
              ? 'No flight bookings match the selected status filter.'
              : 'You have not booked any flights yet. Search available routes to get started.'
          }
          action={
            statusFilter ? (
              <Button variant="outline" onClick={() => setStatusFilter('')}>
                Clear Filter
              </Button>
            ) : (
              <Link href="/flights">
                <Button variant="primary">Browse Flights</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const firstLeg = booking.legs[0];
            const passengerTotal =
              booking.passengerCounts.adults +
              booking.passengerCounts.children +
              booking.passengerCounts.infants;
            const isPendingPayment = booking.status === BookingStatus.PENDING_PAYMENT;

            return (
              <Card key={booking.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-text">
                        {booking.bookingReference}
                      </span>
                      <Badge variant={getBookingStatusVariant(booking.status)}>
                        {booking.status}
                      </Badge>
                      <Badge variant="neutral">
                        {booking.tripType === TripType.ROUND_TRIP ? 'Round Trip' : 'One Way'}
                      </Badge>
                    </div>
                    <p className="text-xs text-text-muted">
                      Booked on {formatDateTime(booking.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-primary">
                      {formatMoney(booking.totalPrice, booking.currency)}
                    </p>
                    <p className="text-xs text-text-muted">
                      {booking.legs.length} leg{booking.legs.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 rounded-lg border border-border bg-bg p-3.5 text-sm sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-text-muted">
                    <Calendar className="h-4 w-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs">Departure (UTC)</p>
                      <p className="font-medium text-text">
                        {firstLeg ? formatUtcDateTime(firstLeg.departureTime) : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-text-muted">
                    <Plane className="h-4 w-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs">Cabin</p>
                      <p className="font-medium text-text">
                        {firstLeg ? formatCabinLabel(firstLeg.cabinClass) : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-text-muted">
                    <Users className="h-4 w-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs">Passengers</p>
                      <p className="font-medium text-text">
                        {passengerTotal} traveler{passengerTotal !== 1 ? 's' : ''} (
                        {booking.passengerCounts.totalSeatsRequired} seat
                        {booking.passengerCounts.totalSeatsRequired !== 1 ? 's' : ''})
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {isPendingPayment && booking.passengers.length > 0 && (
                    <Link href={`/bookings/flight/${encodeURIComponent(booking.id)}/pay`}>
                      <Button variant="accent" size="sm">
                        <CreditCard className="h-4 w-4" />
                        Complete Payment
                      </Button>
                    </Link>
                  )}
                  <Link href={`/bookings/flights/${encodeURIComponent(booking.id)}`}>
                    <Button variant="outline" size="sm">
                      View Details
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
