'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import {
  ArrowDownUp,
  Building2,
  Eye,
  Plane,
  RefreshCw,
  Search,
  Ticket,
} from 'lucide-react';
import { AdminBookingDetailModal } from '@/components/admin/bookings/AdminBookingDetailModal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Pagination,
  Select,
  SkeletonCard,
} from '@/components/ui';
import { getBookingStatusVariant } from '@/config/theme';
import {
  adminBookingsApi,
  formatBookingDateTime,
  formatBookingMoney,
  getBookingContextSummary,
  getBookingUserDisplay,
} from '@/lib/api/admin-bookings';
import { getErrorMessage } from '@/lib/api/client';
import { BookingStatus, BookingType } from '@/types/enums';
import {
  AdminBookingItem,
  AdminBookingSortBy,
  PaginatedAdminBookingsResponse,
} from '@/types/admin-bookings';

export interface AdminBookingsWorkspaceProps {
  initialData?: PaginatedAdminBookingsResponse | null;
  initialUserId?: string;
}

type TypeTab = 'ALL' | BookingType;

const TYPE_TABS: { id: TypeTab; label: string }[] = [
  { id: 'ALL', label: 'All Bookings' },
  { id: BookingType.FLIGHT, label: 'Flight Bookings' },
  { id: BookingType.HOTEL, label: 'Hotel Bookings' },
];

const STATUS_OPTIONS: { value: '' | BookingStatus; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: BookingStatus.CONFIRMED, label: 'Confirmed' },
  { value: BookingStatus.HELD, label: 'Held' },
  { value: BookingStatus.PENDING_PAYMENT, label: 'Pending Payment' },
  { value: BookingStatus.COMPLETED, label: 'Completed' },
  { value: BookingStatus.CANCELLED, label: 'Cancelled' },
  { value: BookingStatus.EXPIRED, label: 'Expired' },
];

const SORT_OPTIONS: { value: AdminBookingSortBy; label: string }[] = [
  { value: 'createdAt', label: 'Created Date' },
  { value: 'updatedAt', label: 'Last Updated' },
  { value: 'totalPrice', label: 'Total Price' },
  { value: 'status', label: 'Status' },
];

const PAGE_LIMIT = 20;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export function AdminBookingsWorkspace({
  initialData,
  initialUserId = '',
}: AdminBookingsWorkspaceProps) {
  const searchParams = useSearchParams();
  const rawUrlUserId = searchParams.get('userId') ?? initialUserId;
  const validUrlUserId =
    rawUrlUserId && OBJECT_ID_REGEX.test(rawUrlUserId.trim()) ? rawUrlUserId.trim() : '';

  const [typeTab, setTypeTab] = React.useState<TypeTab>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<'' | BookingStatus>('');
  const [userIdInput, setUserIdInput] = React.useState(validUrlUserId);
  const [appliedUserId, setAppliedUserId] = React.useState(validUrlUserId);
  const [fromDate, setFromDate] = React.useState('');
  const [toDate, setToDate] = React.useState('');
  const [sortBy, setSortBy] = React.useState<AdminBookingSortBy>('createdAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState<number>(initialData?.page ?? 1);

  const [data, setData] = React.useState<PaginatedAdminBookingsResponse>(
    initialData ?? {
      data: [],
      total: 0,
      page: 1,
      limit: PAGE_LIMIT,
      totalPages: 0,
    },
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = React.useState<AdminBookingItem | null>(null);

  const loadBookings = React.useCallback(
    async (params: {
      nextType: TypeTab;
      nextStatus: '' | BookingStatus;
      nextUserId: string;
      nextFrom: string;
      nextTo: string;
      nextPage: number;
      nextSortBy: AdminBookingSortBy;
      nextSortOrder: 'asc' | 'desc';
    }) => {
      setValidationError(null);
      const trimmedUserId = params.nextUserId.trim();
      if (trimmedUserId && !OBJECT_ID_REGEX.test(trimmedUserId)) {
        setValidationError('User ID filter must be a valid 24-character MongoDB ObjectId.');
        return;
      }
      if (params.nextFrom && params.nextTo && params.nextFrom > params.nextTo) {
        setValidationError('From date must be before or equal to To date.');
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await adminBookingsApi.listPlatformBookings({
          bookingType: params.nextType === 'ALL' ? undefined : params.nextType,
          status: params.nextStatus || undefined,
          userId: trimmedUserId || undefined,
          fromDate: params.nextFrom || undefined,
          toDate: params.nextTo || undefined,
          page: params.nextPage,
          limit: PAGE_LIMIT,
          sortBy: params.nextSortBy,
          sortOrder: params.nextSortOrder,
        });
        setData(res);
        setPage(res.page);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load platform bookings.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!initialData) {
      void loadBookings({
        nextType: 'ALL',
        nextStatus: '',
        nextUserId: validUrlUserId,
        nextFrom: '',
        nextTo: '',
        nextPage: 1,
        nextSortBy: 'createdAt',
        nextSortOrder: 'desc',
      });
    }
  }, [initialData, validUrlUserId, loadBookings]);

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = userIdInput.trim();
    setAppliedUserId(trimmed);
    void loadBookings({
      nextType: typeTab,
      nextStatus: statusFilter,
      nextUserId: trimmed,
      nextFrom: fromDate,
      nextTo: toDate,
      nextPage: 1,
      nextSortBy: sortBy,
      nextSortOrder: sortOrder,
    });
  };

  const handleClearFilters = () => {
    setTypeTab('ALL');
    setStatusFilter('');
    setUserIdInput('');
    setAppliedUserId('');
    setFromDate('');
    setToDate('');
    setSortBy('createdAt');
    setSortOrder('desc');
    void loadBookings({
      nextType: 'ALL',
      nextStatus: '',
      nextUserId: '',
      nextFrom: '',
      nextTo: '',
      nextPage: 1,
      nextSortBy: 'createdAt',
      nextSortOrder: 'desc',
    });
  };

  const hasFilters = Boolean(
    typeTab !== 'ALL' || statusFilter || appliedUserId || fromDate || toDate,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Admin Console
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <span className="text-xs font-medium text-text-muted">Platform Bookings</span>
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Platform Bookings Inspector</h1>
          <p className="text-sm text-text-muted">
            Inspect flight and hotel reservations across all travelers, filter by booking type, status, user, or date range.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={loading}
          onClick={() =>
            void loadBookings({
              nextType: typeTab,
              nextStatus: statusFilter,
              nextUserId: appliedUserId,
              nextFrom: fromDate,
              nextTo: toDate,
              nextPage: page,
              nextSortBy: sortBy,
              nextSortOrder: sortOrder,
            })
          }
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-border pb-4" role="tablist" aria-label="Filter by booking type">
          {TYPE_TABS.map((tab) => {
            const active = typeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTypeTab(tab.id);
                  void loadBookings({
                    nextType: tab.id,
                    nextStatus: statusFilter,
                    nextUserId: appliedUserId,
                    nextFrom: fromDate,
                    nextTo: toDate,
                    nextPage: 1,
                    nextSortBy: sortBy,
                    nextSortOrder: sortOrder,
                  });
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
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

        <form onSubmit={handleApplyFilters} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-2">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                const nextStatus = e.target.value as '' | BookingStatus;
                setStatusFilter(nextStatus);
                void loadBookings({
                  nextType: typeTab,
                  nextStatus,
                  nextUserId: appliedUserId,
                  nextFrom: fromDate,
                  nextTo: toDate,
                  nextPage: 1,
                  nextSortBy: sortBy,
                  nextSortOrder: sortOrder,
                });
              }}
              options={STATUS_OPTIONS}
            />
          </div>

          <div className="lg:col-span-3">
            <Input
              label="Traveler User ID (Optional)"
              placeholder="24-char ObjectId"
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <Input
              label="From Date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <Input
              label="To Date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <Select
              label="Sort By"
              value={sortBy}
              onChange={(e) => {
                const nextSort = e.target.value as AdminBookingSortBy;
                setSortBy(nextSort);
                void loadBookings({
                  nextType: typeTab,
                  nextStatus: statusFilter,
                  nextUserId: appliedUserId,
                  nextFrom: fromDate,
                  nextTo: toDate,
                  nextPage: 1,
                  nextSortBy: nextSort,
                  nextSortOrder: sortOrder,
                });
              }}
              options={SORT_OPTIONS}
            />
          </div>

          <div className="flex items-center gap-2 lg:col-span-1">
            <Button
              type="button"
              variant="outline"
              size="md"
              aria-label="Toggle sort order"
              onClick={() => {
                const nextOrder = sortOrder === 'desc' ? 'asc' : 'desc';
                setSortOrder(nextOrder);
                void loadBookings({
                  nextType: typeTab,
                  nextStatus: statusFilter,
                  nextUserId: appliedUserId,
                  nextFrom: fromDate,
                  nextTo: toDate,
                  nextPage: 1,
                  nextSortBy: sortBy,
                  nextSortOrder: nextOrder,
                });
              }}
            >
              <ArrowDownUp className="h-4 w-4" />
            </Button>
            <Button type="submit" variant="primary" size="md" aria-label="Apply filters">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </form>

        <ErrorBanner title="Invalid Filter" message={validationError} />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span>
            Showing <span className="font-semibold text-text">{data.data.length}</span> of{' '}
            <span className="font-semibold text-text">{data.total}</span> bookings
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="font-semibold text-primary hover:underline underline-offset-2 cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      </Card>

      <ErrorBanner
        title="Could Not Load Bookings"
        message={errorMessage}
        onRetry={() =>
          void loadBookings({
            nextType: typeTab,
            nextStatus: statusFilter,
            nextUserId: appliedUserId,
            nextFrom: fromDate,
            nextTo: toDate,
            nextPage: page,
            nextSortBy: sortBy,
            nextSortOrder: sortOrder,
          })
        }
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : data.data.length === 0 ? (
        <EmptyState
          title="No bookings match these filters"
          description={
            hasFilters
              ? 'Try clearing the status, date range, or user ID filters.'
              : 'Platform flight and hotel bookings will appear here once travelers start booking.'
          }
          icon={<Ticket className="h-6 w-6" />}
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={handleClearFilters}>
                Reset Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((booking) => {
            const traveler = getBookingUserDisplay(booking.user);
            const summary = getBookingContextSummary(booking);

            return (
              <Card
                key={`${booking.bookingType}:${booking.id}`}
                className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">
                      {booking.bookingType === BookingType.FLIGHT ? (
                        <Plane className="h-3 w-3" />
                      ) : (
                        <Building2 className="h-3 w-3" />
                      )}
                      {booking.bookingType === BookingType.FLIGHT ? 'Flight' : 'Hotel'}
                    </Badge>
                    <Badge variant={getBookingStatusVariant(booking.status)}>
                      {booking.status}
                    </Badge>
                    <span className="font-mono text-sm font-bold text-text">
                      {booking.bookingReference}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-text">{summary}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                    <span>
                      Traveler: <span className="font-medium text-text">{traveler.name}</span>
                      {traveler.email ? ` (${traveler.email})` : ''}
                    </span>
                    <span>Created: {formatBookingDateTime(booking.createdAt)}</span>
                    {booking.confirmedAt && (
                      <span>Confirmed: {formatBookingDateTime(booking.confirmedAt)}</span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                  <span className="text-lg font-bold text-text">
                    {formatBookingMoney(booking.totalPrice, booking.currency)}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedBooking(booking)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Details
                  </Button>
                </div>
              </Card>
            );
          })}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={(nextPage) =>
              void loadBookings({
                nextType: typeTab,
                nextStatus: statusFilter,
                nextUserId: appliedUserId,
                nextFrom: fromDate,
                nextTo: toDate,
                nextPage,
                nextSortBy: sortBy,
                nextSortOrder: sortOrder,
              })
            }
          />
        </div>
      )}

      <AdminBookingDetailModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </div>
  );
}
