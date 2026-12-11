'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileText,
  Plane,
  RefreshCw,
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
  Pagination,
  Select,
  useToast,
} from '@/components/ui';
import { getBookingStatusVariant, getFlightStatusVariant } from '@/config/theme';
import {
  airlineFlightBookingsApi,
  formatBookingCabinLabel,
  formatManifestTimestamp,
  type FlightBookingsListResponse,
  type FlightHeaderContext,
  type PassengerManifestRow,
} from '@/lib/api/airline-flight-bookings';
import { getErrorMessage } from '@/lib/api/client';
import { BookingStatus } from '@/types/enums';

interface FlightBookingsWorkspaceProps {
  flight: FlightHeaderContext;
  initialBookings: FlightBookingsListResponse | null;
  initialError: string | null;
}

export function FlightBookingsWorkspace({
  flight,
  initialBookings,
  initialError,
}: FlightBookingsWorkspaceProps) {
  const { toast } = useToast();

  const [bookingsData, setBookingsData] = React.useState<FlightBookingsListResponse | null>(
    initialBookings,
  );
  const [loadError, setLoadError] = React.useState<string | null>(initialError);
  const [isLoading, setIsLoading] = React.useState(false);

  const [statusFilter, setStatusFilter] = React.useState<
    '' | BookingStatus.CONFIRMED | BookingStatus.CANCELLED
  >('');
  const [currentPage, setCurrentPage] = React.useState(initialBookings?.page ?? 1);

  const [manifestRows, setManifestRows] = React.useState<PassengerManifestRow[] | null>(null);
  const [manifestLoading, setManifestLoading] = React.useState(false);
  const [csvDownloading, setCsvDownloading] = React.useState(false);
  const [manifestError, setManifestError] = React.useState<string | null>(null);

  const fetchBookings = React.useCallback(
    async (
      page = currentPage,
      status = statusFilter,
    ) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const res = await airlineFlightBookingsApi.listBookings(flight.id, {
          page,
          limit: 10,
          status: status || undefined,
        });
        setBookingsData(res);
        setCurrentPage(res.page);
      } catch (err) {
        setLoadError(getErrorMessage(err, 'Unable to load flight bookings.'));
      } finally {
        setIsLoading(false);
      }
    },
    [flight.id, currentPage, statusFilter],
  );

  const handleDownloadCsv = async () => {
    setCsvDownloading(true);
    setManifestError(null);
    try {
      await airlineFlightBookingsApi.downloadManifestCsv(flight.id, flight.flightNumber);
      toast({
        variant: 'success',
        title: 'Manifest downloaded',
        description: `CSV passenger manifest exported for ${flight.flightNumber}.`,
      });
    } catch (err) {
      setManifestError(getErrorMessage(err, 'Unable to export passenger manifest CSV.'));
    } finally {
      setCsvDownloading(false);
    }
  };

  const handleLoadManifestPreview = async () => {
    setManifestLoading(true);
    setManifestError(null);
    try {
      const rows = await airlineFlightBookingsApi.getManifestJson(flight.id);
      setManifestRows(rows);
    } catch (err) {
      setManifestError(getErrorMessage(err, 'Unable to load passenger manifest preview.'));
    } finally {
      setManifestLoading(false);
    }
  };

  const handleDownloadJson = () => {
    if (!manifestRows) return;
    const blob = new Blob([JSON.stringify(manifestRows, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `passenger-manifest-${flight.flightNumber.toLowerCase()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const totalPages = bookingsData
    ? Math.max(1, Math.ceil(bookingsData.total / bookingsData.limit))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/moderator/airline/flights"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to airline flights
        </Link>
        <Badge variant={getFlightStatusVariant(flight.status)}>{flight.status}</Badge>
      </div>

      {/* Flight Header */}
      <header className="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-primary-soft p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{flight.airline.iataCode}</Badge>
            <span className="font-mono text-sm font-semibold text-primary">
              {flight.flightNumber}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Bookings & Passenger Manifest — {flight.departureAirport.iataCode} →{' '}
            {flight.arrivalAirport.iataCode}
          </h1>
          <p className="text-sm text-text-muted">
            Departure: {formatManifestTimestamp(flight.departureTime)} ({flight.departureAirport.timezone})
            {' · '}
            Arrival: {formatManifestTimestamp(flight.arrivalTime)} ({flight.arrivalAirport.timezone})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleLoadManifestPreview()}
            isLoading={manifestLoading}
          >
            <FileText className="h-4 w-4" />
            Preview Manifest
          </Button>
          <Button
            type="button"
            variant="accent"
            onClick={() => void handleDownloadCsv()}
            isLoading={csvDownloading}
          >
            <Download className="h-4 w-4" />
            Export CSV Manifest
          </Button>
        </div>
      </header>

      {manifestError && <ErrorBanner title="Manifest export failed" message={manifestError} />}

      {/* Remaining Cabin Availability */}
      {bookingsData && bookingsData.cabins.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {bookingsData.cabins.map((cabin) => (
            <Card key={cabin.cabinClass} className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">
                {formatBookingCabinLabel(cabin.cabinClass)}
              </p>
              <p className="mt-1 text-2xl font-bold text-text">{cabin.availableSeats}</p>
              <p className="text-xs text-text-muted">seats remaining</p>
            </Card>
          ))}
        </div>
      )}

      {/* Manifest Preview Table */}
      {manifestRows !== null && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardHeader className="mb-0">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                <CardTitle>Confirmed Passenger Manifest ({manifestRows.length})</CardTitle>
              </div>
              <CardDescription>
                Live passenger list for confirmed bookings on {flight.flightNumber}.
              </CardDescription>
            </CardHeader>
            <div className="flex gap-2">
              {manifestRows.length > 0 && (
                <Button type="button" variant="outline" size="sm" onClick={handleDownloadJson}>
                  <Download className="h-3.5 w-3.5" />
                  Download JSON
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setManifestRows(null)}
              >
                Hide Preview
              </Button>
            </div>
          </div>

          {manifestRows.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No confirmed passengers yet"
              description="Confirmed passengers and their e-ticket references will appear here once bookings are paid."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-sm">
                <thead>
                  <tr className="bg-surface-muted text-left text-xs font-semibold uppercase tracking-wide text-text-muted">
                    <th className="px-3 py-2.5">Passenger</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Booking Ref</th>
                    <th className="px-3 py-2.5">Cabin</th>
                    <th className="px-3 py-2.5">Seat</th>
                    <th className="px-3 py-2.5">E-Ticket</th>
                    <th className="px-3 py-2.5">Extra Bags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {manifestRows.map((row, idx) => (
                    <tr key={`${row.bookingReference}-${row.name}-${idx}`}>
                      <td className="px-3 py-2.5 font-medium text-text">{row.name}</td>
                      <td className="px-3 py-2.5 text-text-muted">{row.type}</td>
                      <td className="px-3 py-2.5 font-mono text-xs font-semibold text-primary">
                        {row.bookingReference}
                      </td>
                      <td className="px-3 py-2.5 text-text-muted">
                        {formatBookingCabinLabel(row.cabin)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-text">
                        {row.seat ?? 'Unassigned'}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-text-muted">
                        {row.eTicketReference ?? '—'}
                      </td>
                      <td className="px-3 py-2.5 text-text-muted">{row.extraBaggageCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Bookings List */}
      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <CardHeader className="mb-0">
            <CardTitle>Flight Bookings</CardTitle>
            <CardDescription>
              Confirmed and cancelled reservations for flight {flight.flightNumber}.
            </CardDescription>
          </CardHeader>

          <div className="flex flex-wrap items-end gap-2">
            <div className="w-48">
              <Select
                label="Booking Status"
                value={statusFilter}
                onChange={(e) => {
                  const next = e.target.value as
                    | ''
                    | BookingStatus.CONFIRMED
                    | BookingStatus.CANCELLED;
                  setStatusFilter(next);
                  void fetchBookings(1, next);
                }}
                options={[
                  { value: '', label: 'Confirmed & Cancelled' },
                  { value: BookingStatus.CONFIRMED, label: 'Confirmed only' },
                  { value: BookingStatus.CANCELLED, label: 'Cancelled only' },
                ]}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void fetchBookings(currentPage, statusFilter)}
              isLoading={isLoading}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {loadError && (
          <ErrorBanner
            title="Unable to load bookings"
            message={loadError}
            onRetry={() => void fetchBookings(currentPage, statusFilter)}
          />
        )}

        {bookingsData && bookingsData.data.length === 0 && !loadError && (
          <EmptyState
            icon={<Plane className="h-6 w-6" />}
            title="No flight bookings found"
            description="No confirmed or cancelled bookings match the selected status filter for this flight."
          />
        )}

        {bookingsData && bookingsData.data.length > 0 && (
          <div className="space-y-3">
            {bookingsData.data.map((booking) => (
              <div
                key={booking.bookingReference}
                className="rounded-xl border border-border bg-surface-muted p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-bold text-text">
                      {booking.bookingReference}
                    </span>
                    <Badge variant={getBookingStatusVariant(booking.status)}>
                      {booking.status}
                    </Badge>
                    <Badge variant="primary">{formatBookingCabinLabel(booking.cabin)}</Badge>
                  </div>
                  <span className="text-xs text-text-muted">
                    {booking.passengers.length} passenger
                    {booking.passengers.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {booking.passengers.map((passenger, idx) => (
                    <span
                      key={`${booking.bookingReference}-${passenger.name}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium text-text">{passenger.name}</span>
                      <span className="font-mono text-text-subtle">
                        {passenger.seat ? `Seat ${passenger.seat}` : 'No seat'}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ))}

            <Pagination
              page={bookingsData.page}
              totalPages={totalPages}
              total={bookingsData.total}
              onPageChange={(nextPage) => void fetchBookings(nextPage, statusFilter)}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
