'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CreditCard,
  Star,
  Users,
} from 'lucide-react';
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
  formatMoney,
  listHotelBookings,
  type HotelBookingGroup,
  type HotelBookingListItem,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { BookingStatus } from '@/types/enums';

const GROUP_TABS: Array<{ value: '' | HotelBookingGroup; label: string }> = [
  { value: '', label: 'All Stays' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
];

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
  { value: 'checkInDate:asc', label: 'Soonest Check-in' },
  { value: 'checkInDate:desc', label: 'Latest Check-in' },
  { value: 'totalPrice:desc', label: 'Highest Total' },
  { value: 'totalPrice:asc', label: 'Lowest Total' },
];

function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
}

export function MyHotelBookingsList() {
  const [bookings, setBookings] = React.useState<HotelBookingListItem[]>([]);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [groupFilter, setGroupFilter] = React.useState<'' | HotelBookingGroup>('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [sortValue, setSortValue] = React.useState('createdAt:desc');
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadBookings = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sortBy, sortOrder] = sortValue.split(':') as [
        'createdAt' | 'checkInDate' | 'totalPrice',
        'asc' | 'desc',
      ];
      const res = await listHotelBookings({
        page,
        limit: 10,
        ...(groupFilter ? { group: groupFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        sortBy,
        sortOrder,
      });
      setBookings(res.data);
      setTotalPages(res.meta.totalPages || 1);
      setTotal(res.meta.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your hotel bookings.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, groupFilter, statusFilter, sortValue]);

  React.useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text">My Hotel Bookings</h1>
          <p className="mt-1 text-sm text-text-muted">
            Track upcoming stays, past reservations, cancellations, refunds, and submit stay
            reviews.
          </p>
        </div>
        <Link href="/hotels">
          <Button variant="primary">
            <Building2 className="h-4 w-4" />
            Search Hotels
          </Button>
        </Link>
      </div>

      {/* Group Tabs + Filters */}
      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {GROUP_TABS.map((tab) => {
            const active = groupFilter === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setGroupFilter(tab.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-surface-muted text-text-muted hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-3">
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
            <p className="pb-2.5 text-sm text-text-muted">
              Showing <strong className="text-text">{bookings.length}</strong> of{' '}
              <strong className="text-text">{total}</strong> reservation{total !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </Card>

      <ErrorBanner
        message={error}
        title="Could not load hotel bookings"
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
          icon={<Building2 className="h-6 w-6" />}
          title="No hotel reservations found"
          description={
            groupFilter || statusFilter
              ? 'No hotel bookings match your current filter selection.'
              : 'You have not booked any hotels yet. Explore stays to make your first reservation.'
          }
          action={
            groupFilter || statusFilter ? (
              <Button
                variant="outline"
                onClick={() => {
                  setGroupFilter('');
                  setStatusFilter('');
                  setPage(1);
                }}
              >
                Clear Filters
              </Button>
            ) : (
              <Link href="/hotels">
                <Button variant="primary">Browse Hotels</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isPendingPayment = booking.status === BookingStatus.PENDING_PAYMENT;
            const canReview =
              booking.status === BookingStatus.COMPLETED ||
              (booking.status === BookingStatus.CONFIRMED &&
                new Date(booking.checkOutDate).getTime() <= Date.now());
            const reviewHref = `/hotels/${encodeURIComponent(booking.hotelId)}/review?bookingId=${encodeURIComponent(booking.id)}`;

            return (
              <Card key={booking.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-text">
                        {booking.hotelName || 'Hotel Reservation'}
                      </h2>
                      <Badge variant={getBookingStatusVariant(booking.status)}>
                        {booking.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-text-muted">
                      Ref:{' '}
                      <span className="font-mono font-semibold text-text">
                        {booking.bookingReference}
                      </span>{' '}
                      • Booked {new Date(booking.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-primary">
                      {formatMoney(booking.totalPrice, booking.currency)}
                    </p>
                    <p className="text-xs text-text-muted">
                      {booking.nights} night{booking.nights !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 rounded-lg border border-border bg-bg p-3.5 text-sm sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-text-muted">
                    <Calendar className="h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs">Stay Dates</p>
                      <p className="font-medium text-text">
                        {formatUtcDate(booking.checkInDate)} → {formatUtcDate(booking.checkOutDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-text-muted">
                    <BedDouble className="h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs">Rooms</p>
                      <p className="font-medium text-text">
                        {booking.rooms.length} room{booking.rooms.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-text-muted">
                    <Users className="h-4 w-4 shrink-0 text-primary" />
                    <div>
                      <p className="text-xs">Guests</p>
                      <p className="font-medium text-text">
                        {booking.guestCount} guest{booking.guestCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {isPendingPayment && (
                    <Link href={`/bookings/hotel/${encodeURIComponent(booking.id)}/pay`}>
                      <Button variant="accent" size="sm">
                        <CreditCard className="h-4 w-4" />
                        Complete Payment
                      </Button>
                    </Link>
                  )}
                  {canReview && (
                    <Link href={reviewHref}>
                      <Button variant="accent" size="sm">
                        <Star className="h-4 w-4" />
                        Write a Review
                      </Button>
                    </Link>
                  )}
                  <Link href={`/bookings/hotels/${encodeURIComponent(booking.id)}`}>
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
