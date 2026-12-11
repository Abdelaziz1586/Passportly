'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Building2,
  Compass,
  DollarSign,
  Flag,
  Plane,
  RefreshCw,
  Star,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  SkeletonCard,
} from '@/components/ui';
import { getBookingStatusVariant, getRoleLabel } from '@/config/theme';
import { adminAnalyticsApi } from '@/lib/api/admin-analytics';
import { formatMoney } from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import type { AdminAnalyticsResponse } from '@/types/admin-analytics';

const WINDOW_OPTIONS = [
  { days: 7, label: '7 Days' },
  { days: 30, label: '30 Days' },
  { days: 90, label: '90 Days' },
  { days: 365, label: '1 Year' },
] as const;

export interface AdminAnalyticsWorkspaceProps {
  initialData?: AdminAnalyticsResponse | null;
}

export function AdminAnalyticsWorkspace({ initialData }: AdminAnalyticsWorkspaceProps) {
  const [days, setDays] = React.useState<number>(initialData?.windowDays ?? 30);
  const [data, setData] = React.useState<AdminAnalyticsResponse | null>(initialData ?? null);
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);

  const loadAnalytics = React.useCallback(async (targetDays: number) => {
    setLoading(true);
    setError(null);
    try {
      const next = await adminAnalyticsApi.getAnalytics(targetDays);
      setData(next);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load platform analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!initialData) {
      void loadAnalytics(days);
    }
  }, [initialData, days, loadAnalytics]);

  const handleWindowChange = (nextDays: number) => {
    setDays(nextDays);
    void loadAnalytics(nextDays);
  };

  // Bucket daily trends into at most 15 bars for crisp visual readability on 90d / 365d windows
  const chartBuckets = React.useMemo(() => {
    if (!data?.dailyTrends.length) return [];
    const trends = data.dailyTrends;
    if (trends.length <= 15) {
      return trends.map((t) => ({
        label: t.date.slice(5),
        fullRange: t.date,
        flights: t.flightBookings,
        hotels: t.hotelBookings,
        users: t.newUsers,
      }));
    }
    const bucketSize = Math.ceil(trends.length / 14);
    const grouped: Array<{
      label: string;
      fullRange: string;
      flights: number;
      hotels: number;
      users: number;
    }> = [];
    for (let i = 0; i < trends.length; i += bucketSize) {
      const slice = trends.slice(i, i + bucketSize);
      grouped.push({
        label: slice[0].date.slice(5),
        fullRange:
          slice.length > 1
            ? `${slice[0].date} → ${slice[slice.length - 1].date}`
            : slice[0].date,
        flights: slice.reduce((sum, item) => sum + item.flightBookings, 0),
        hotels: slice.reduce((sum, item) => sum + item.hotelBookings, 0),
        users: slice.reduce((sum, item) => sum + item.newUsers, 0),
      });
    }
    return grouped;
  }, [data]);

  const maxBucketValue = React.useMemo(() => {
    return Math.max(
      1,
      ...chartBuckets.map((b) => Math.max(b.flights + b.hotels, b.users)),
    );
  }, [chartBuckets]);

  const totalUsersByRole = React.useMemo(
    () => Math.max(1, ...(data ? [data.usersByRole.reduce((s, r) => s + r.count, 0)] : [1])),
    [data],
  );

  const totalBookingsAcrossStatuses = React.useMemo(
    () =>
      Math.max(
        1,
        ...(data ? [data.bookingsByStatus.reduce((s, b) => s + b.totalCount, 0)] : [1]),
      ),
    [data],
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Admin Console
          </Link>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold text-text sm:text-3xl">Platform Analytics</h1>
          </div>
          <p className="text-sm text-text-muted">
            Live booking volume, currency revenue & refunds, user growth, and top-performing providers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-surface p-1">
            {WINDOW_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => handleWindowChange(opt.days)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  days === opt.days
                    ? 'bg-primary text-primary-foreground'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            isLoading={loading}
            onClick={() => void loadAnalytics(days)}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <ErrorBanner
        title="Could not load analytics"
        message={error}
        onRetry={() => void loadAnalytics(days)}
      />

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : data ? (
        <>
          {/* KPI Summary Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
                <span>Total Accounts</span>
                <Users className="h-4 w-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-text">{data.overview.totalUsers}</p>
              <p className="text-xs text-text-muted">
                <strong className="text-success">+{data.overview.newUsersInWindow}</strong> in last{' '}
                {data.windowDays}d • {data.overview.suspendedUsers} suspended
              </p>
            </Card>

            <Card className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
                <span>Total Bookings</span>
                <Ticket className="h-4 w-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-text">
                {data.overview.totalFlightBookings + data.overview.totalHotelBookings}
              </p>
              <p className="text-xs text-text-muted">
                {data.overview.confirmedFlightBookings + data.overview.confirmedHotelBookings}{' '}
                confirmed ({data.overview.totalFlightBookings} flight •{' '}
                {data.overview.totalHotelBookings} hotel)
              </p>
            </Card>

            <Card className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
                <span>Active Providers</span>
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-text">
                {data.overview.activeAirlines + data.overview.activeHotels}
              </p>
              <p className="text-xs text-text-muted">
                {data.overview.activeAirlines}/{data.overview.totalAirlines} airlines •{' '}
                {data.overview.activeHotels}/{data.overview.totalHotels} hotels
              </p>
            </Card>

            <Card className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
                <span>Community & Moderation</span>
                <Flag className="h-4 w-4 text-accent" />
              </div>
              <p className="text-3xl font-bold text-text">{data.overview.pendingReports}</p>
              <p className="text-xs text-text-muted">
                Pending reports • {data.overview.publicItineraries} public trips •{' '}
                {data.overview.publishedBlogPosts} stories
              </p>
            </Card>
          </div>

          {/* Revenue by Currency */}
          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <DollarSign className="h-5 w-5 text-primary" />
                Verified Revenue & Refunds by Currency
              </CardTitle>
              <CardDescription>
                Aggregated from succeeded Stripe payments and processed refunds across all currencies.
              </CardDescription>
            </CardHeader>

            {data.revenueByCurrency.length === 0 ? (
              <EmptyState
                icon={<DollarSign className="h-6 w-6" />}
                title="No settled Stripe payments yet"
                description="Completed Stripe payments and processed refunds will appear here automatically."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.revenueByCurrency.map((row) => (
                  <div
                    key={row.currency}
                    className="rounded-xl border border-border bg-bg p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="primary">{row.currency}</Badge>
                      <span className="text-xs text-text-muted">
                        {row.succeededPayments} payment{row.succeededPayments === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-text-muted">Net Revenue</p>
                      <p className="text-2xl font-bold text-primary">
                        {formatMoney(row.netRevenue, row.currency)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-text-muted">
                      <span>Gross: {formatMoney(row.grossRevenue, row.currency)}</span>
                      <span>
                        Refunds: {formatMoney(row.refundedAmount, row.currency)} (
                        {row.succeededRefunds})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Activity Trend Chart */}
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardHeader className="mb-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Activity Trend (Last {data.windowDays} Days)
                </CardTitle>
                <CardDescription>
                  Daily volume of flight bookings, hotel reservations, and new account signups.
                </CardDescription>
              </CardHeader>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-primary" />
                  Flight Bookings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-accent" />
                  Hotel Bookings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-info" />
                  New Users
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="flex h-48 min-w-[520px] items-end gap-2 border-b border-border px-2 pt-4">
                {chartBuckets.map((bucket) => {
                  const totalBookings = bucket.flights + bucket.hotels;
                  const flightPct = Math.round((bucket.flights / maxBucketValue) * 100);
                  const hotelPct = Math.round((bucket.hotels / maxBucketValue) * 100);
                  const userPct = Math.round((bucket.users / maxBucketValue) * 100);
                  return (
                    <div
                      key={bucket.fullRange}
                      title={`${bucket.fullRange}: ${bucket.flights} flights, ${bucket.hotels} hotels, ${bucket.users} new users`}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <div className="flex h-36 w-full items-end justify-center gap-1">
                        <div className="flex h-full w-3 flex-col justify-end overflow-hidden rounded-t bg-surface-muted">
                          {totalBookings > 0 && (
                            <>
                              <div
                                className="w-full bg-accent transition-all"
                                style={{ height: `${hotelPct}%` }}
                              />
                              <div
                                className="w-full bg-primary transition-all"
                                style={{ height: `${flightPct}%` }}
                              />
                            </>
                          )}
                        </div>
                        <div className="flex h-full w-2.5 flex-col justify-end overflow-hidden rounded-t bg-surface-muted">
                          {bucket.users > 0 && (
                            <div
                              className="w-full bg-info transition-all"
                              style={{ height: `${userPct}%` }}
                            />
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] text-text-subtle">{bucket.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Status & Role Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-4">
              <CardHeader className="mb-0">
                <CardTitle className="text-base">Bookings by Status</CardTitle>
                <CardDescription>
                  Combined flight and hotel reservations grouped by lifecycle state.
                </CardDescription>
              </CardHeader>
              <div className="space-y-3">
                {data.bookingsByStatus.map((row) => {
                  const pct = Math.round((row.totalCount / totalBookingsAcrossStatuses) * 100);
                  return (
                    <div key={row.status} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <Badge variant={getBookingStatusVariant(row.status)}>{row.status}</Badge>
                          <span className="text-text-muted">
                            {row.flightCount} flight • {row.hotelCount} hotel
                          </span>
                        </div>
                        <span className="font-semibold text-text">{row.totalCount}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="space-y-4">
              <CardHeader className="mb-0">
                <CardTitle className="text-base">Accounts by Role & Content Health</CardTitle>
                <CardDescription>
                  Distribution across platform roles plus community content counters.
                </CardDescription>
              </CardHeader>
              <div className="space-y-3">
                {data.usersByRole.map((row) => {
                  const pct = Math.round((row.count / totalUsersByRole) * 100);
                  return (
                    <div key={row.role} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-text">{getRoleLabel(row.role)}</span>
                        <span className="font-semibold text-text">
                          {row.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                          className="h-full rounded-full bg-accent transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-border pt-4 text-center">
                <div className="rounded-lg bg-bg p-2.5">
                  <Compass className="mx-auto mb-1 h-4 w-4 text-primary" />
                  <p className="text-lg font-bold text-text">{data.overview.totalItineraries}</p>
                  <p className="text-[11px] text-text-muted">Itineraries</p>
                </div>
                <div className="rounded-lg bg-bg p-2.5">
                  <BookOpen className="mx-auto mb-1 h-4 w-4 text-primary" />
                  <p className="text-lg font-bold text-text">{data.overview.publishedBlogPosts}</p>
                  <p className="text-[11px] text-text-muted">Blog Stories</p>
                </div>
                <div className="rounded-lg bg-bg p-2.5">
                  <Star className="mx-auto mb-1 h-4 w-4 text-accent" />
                  <p className="text-lg font-bold text-text">{data.overview.totalReviews}</p>
                  <p className="text-[11px] text-text-muted">Hotel Reviews</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Top Providers */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="space-y-4">
              <CardHeader className="mb-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Building2 className="h-4 w-4 text-primary" />
                  Top Hotels by Reservations
                </CardTitle>
              </CardHeader>
              {data.topHotels.length === 0 ? (
                <p className="text-sm text-text-muted">No hotel booking data recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.topHotels.map((hotel, idx) => (
                    <div
                      key={hotel.hotelId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-text">
                          #{idx + 1} {hotel.hotelName}
                        </p>
                        <p className="text-xs text-text-muted">
                          {hotel.bookingsCount} booking{hotel.bookingsCount === 1 ? '' : 's'}
                          {hotel.averageRating > 0 ? ` • ${hotel.averageRating.toFixed(1)} ★` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold text-primary">
                        {formatMoney(hotel.totalRevenue, hotel.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-4">
              <CardHeader className="mb-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Plane className="h-4 w-4 text-primary" />
                  Top Airlines by Booked Legs
                </CardTitle>
              </CardHeader>
              {data.topAirlines.length === 0 ? (
                <p className="text-sm text-text-muted">No flight booking data recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.topAirlines.map((airline, idx) => (
                    <div
                      key={airline.airlineId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-text">
                          #{idx + 1} {airline.airlineName}{' '}
                          <span className="font-mono text-xs text-primary">
                            ({airline.iataCode})
                          </span>
                        </p>
                        <p className="text-xs text-text-muted">
                          {airline.flightsCount} scheduled flight
                          {airline.flightsCount === 1 ? '' : 's'}
                        </p>
                      </div>
                      <Badge variant="primary">
                        {airline.bookingsCount} booked leg{airline.bookingsCount === 1 ? '' : 's'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
