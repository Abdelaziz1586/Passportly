'use client';

import Link from 'next/link';
import * as React from 'react';
import { Armchair, ArrowLeft, CheckCircle2, Plane, User } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  PageLoading,
  useToast,
} from '@/components/ui';
import {
  formatCabinLabel,
  getFlightBookingDetails,
  getFlightSeatMap,
  selectFlightSeat,
  type FlightBookingDetails,
  type SeatMapResponse,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { PassengerType } from '@/types/enums';

export interface SeatMapWorkspaceProps {
  bookingId: string;
}

export function SeatMapWorkspace({ bookingId }: SeatMapWorkspaceProps) {
  const { toast } = useToast();

  const [booking, setBooking] = React.useState<FlightBookingDetails | null>(null);
  const [seatMap, setSeatMap] = React.useState<SeatMapResponse | null>(null);
  const [selectedLegIndex, setSelectedLegIndex] = React.useState(0);
  const [selectedPassengerId, setSelectedPassengerId] = React.useState<string>('');
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [busySeat, setBusySeat] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [details, map] = await Promise.all([
        getFlightBookingDetails(bookingId),
        getFlightSeatMap(bookingId),
      ]);
      setBooking(details);
      setSeatMap(map);

      const seatable = details.passengers.filter(
        (p) => p.type !== PassengerType.INFANT && Boolean(p.id),
      );
      setSelectedPassengerId((prev) =>
        prev && seatable.some((p) => p.id === prev) ? prev : seatable[0]?.id || '',
      );
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Unable to load interactive seat map.'));
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSelectSeat = async (seatLabel: string) => {
    if (!selectedPassengerId || !seatMap) return;
    setBusySeat(seatLabel);
    setActionError(null);
    try {
      const res = await selectFlightSeat(bookingId, {
        passengerId: selectedPassengerId,
        seat: seatLabel,
        legIndex: selectedLegIndex,
      });
      toast({
        title: `Seat ${res.seat} assigned`,
        description: res.previousSeat
          ? `Moved from ${res.previousSeat} to ${res.seat} (free of charge).`
          : `Seat ${res.seat} reserved for this leg.`,
        variant: 'success',
      });
      const updatedMap = await getFlightSeatMap(bookingId);
      setSeatMap(updatedMap);
    } catch (err) {
      setActionError(
        getErrorMessage(err, 'Could not assign this seat. It may have just been taken.'),
      );
    } finally {
      setBusySeat(null);
    }
  };

  if (isLoading) {
    return <PageLoading message="Loading aircraft cabin seat map..." />;
  }

  if (loadError || !booking || !seatMap) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to load seat map"
          message={loadError || 'Seat map unavailable.'}
          onRetry={() => void loadData()}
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

  const activeLeg = seatMap.legs.find((l) => l.legIndex === selectedLegIndex) || seatMap.legs[0];
  const seatablePassengers = booking.passengers.filter(
    (p) => p.type !== PassengerType.INFANT && Boolean(p.id),
  );
  const infantPassengers = booking.passengers.filter((p) => p.type === PassengerType.INFANT);

  if (!activeLeg || seatablePassengers.length === 0) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <EmptyState
          icon={<Armchair className="h-6 w-6" />}
          title="Seat selection unavailable"
          description="Submit passenger details first or verify that this booking has seatable passengers."
          action={
            <Link href={`/bookings/flights/${encodeURIComponent(bookingId)}`}>
              <Button variant="primary">Back to Flight Booking</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const takenSet = new Set(activeLeg.takenSeats);
  const yourSeatByPassenger = new Map(activeLeg.yourSeats.map((s) => [s.passengerId, s.seat]));
  const yourSeatOwnerBySeat = new Map(activeLeg.yourSeats.map((s) => [s.seat, s.passengerId]));

  const rows: number[] = [];
  for (let r = activeLeg.firstRow; r <= activeLeg.lastRow; r += 1) {
    rows.push(r);
  }

  const aisleSplitIndex = Math.ceil(activeLeg.seatLetters.length / 2);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/bookings/flights/${encodeURIComponent(bookingId)}`}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Booking {booking.bookingReference}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            Interactive Seat Map Selection
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Choose or change complimentary seats for each seated passenger in your cabin.
          </p>
        </div>

        <Badge variant="primary">{formatCabinLabel(activeLeg.cabinClass)}</Badge>
      </div>

      {seatMap.legs.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {seatMap.legs.map((leg) => {
            const isSelected = leg.legIndex === activeLeg.legIndex;
            return (
              <button
                key={leg.legIndex}
                type="button"
                onClick={() => setSelectedLegIndex(leg.legIndex)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border bg-surface text-text-muted hover:text-text'
                }`}
              >
                <Plane className="h-4 w-4" />
                {leg.legIndex === 0 ? 'Outbound' : 'Return'}: {leg.flightNumber} (
                {formatCabinLabel(leg.cabinClass)})
              </button>
            );
          })}
        </div>
      )}

      {!activeLeg.selectable && (
        <Alert variant="warning" title="Seat selection locked for this leg">
          This flight has already departed or been cancelled, so seats can no longer be changed.
        </Alert>
      )}

      <ErrorBanner message={actionError} title="Seat assignment failed" />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Passenger Selector */}
        <div className="space-y-4">
          <Card className="space-y-3">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-primary" />
                Select Passenger
              </CardTitle>
              <CardDescription>
                Pick a passenger below, then click any available seat on the map.
              </CardDescription>
            </CardHeader>

            <div className="space-y-2">
              {seatablePassengers.map((p) => {
                const pid = p.id!;
                const currentSeat = yourSeatByPassenger.get(pid);
                const isActive = pid === selectedPassengerId;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setSelectedPassengerId(pid)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm transition-colors cursor-pointer ${
                      isActive
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-bg text-text hover:border-border-strong'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">
                        {p.firstName} {p.lastName}
                      </p>
                      <p className="text-xs text-text-muted">{p.type}</p>
                    </div>
                    <Badge variant={currentSeat ? 'primary' : 'neutral'}>
                      {currentSeat || 'No Seat'}
                    </Badge>
                  </button>
                );
              })}

              {infantPassengers.map((inf, idx) => (
                <div
                  key={inf.id || idx}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/40 px-3.5 py-2.5 text-xs text-text-muted"
                >
                  <span>
                    {inf.firstName} {inf.lastName} (Infant)
                  </span>
                  <span>Lap infant — no seat</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-2.5 text-xs">
            <p className="font-semibold text-text">Seat Legend</p>
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded border border-border bg-surface" />
              <span className="text-text-muted">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded bg-primary" />
              <span className="text-text-muted">Selected passenger&apos;s seat</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded border border-accent bg-accent-soft" />
              <span className="text-text-muted">Other passenger in your booking</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded bg-surface-muted border border-border" />
              <span className="text-text-muted">Occupied</span>
            </div>
          </Card>
        </div>

        {/* Cabin Seat Grid */}
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 className="text-base font-semibold text-text">
                Flight {activeLeg.flightNumber} — {formatCabinLabel(activeLeg.cabinClass)} Cabin
              </h2>
              <p className="text-xs text-text-muted">
                Rows {activeLeg.firstRow}–{activeLeg.lastRow} ({activeLeg.totalSeats} total seats)
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-success">
              <CheckCircle2 className="h-4 w-4" />
              Complimentary Seat Selection
            </div>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="inline-block min-w-full space-y-2">
              {/* Column letters header */}
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-text-subtle">
                <span className="w-8 text-center">Row</span>
                {activeLeg.seatLetters.map((letter, colIdx) => (
                  <React.Fragment key={letter}>
                    {colIdx === aisleSplitIndex && <span className="w-6" aria-hidden="true" />}
                    <span className="w-10 text-center">{letter}</span>
                  </React.Fragment>
                ))}
              </div>

              {rows.map((rowNum) => (
                <div key={rowNum} className="flex items-center justify-center gap-2">
                  <span className="w-8 text-center font-mono text-xs font-semibold text-text-muted">
                    {rowNum}
                  </span>
                  {activeLeg.seatLetters.map((letter, colIdx) => {
                    const seatIndexInCabin =
                      (rowNum - activeLeg.firstRow) * activeLeg.seatLetters.length + colIdx;
                    const seatExists = seatIndexInCabin < activeLeg.totalSeats;
                    const seatLabel = `${rowNum}${letter}`;

                    if (!seatExists) {
                      return (
                        <React.Fragment key={seatLabel}>
                          {colIdx === aisleSplitIndex && <span className="w-6" aria-hidden="true" />}
                          <span className="h-10 w-10" aria-hidden="true" />
                        </React.Fragment>
                      );
                    }

                    const ownerId = yourSeatOwnerBySeat.get(seatLabel);
                    const isMineSelected = ownerId === selectedPassengerId;
                    const isOtherMine = Boolean(ownerId && ownerId !== selectedPassengerId);
                    const isOccupied = takenSet.has(seatLabel) && !ownerId;
                    const isDisabled =
                      !activeLeg.selectable ||
                      isOccupied ||
                      isOtherMine ||
                      busySeat !== null;

                    return (
                      <React.Fragment key={seatLabel}>
                        {colIdx === aisleSplitIndex && <span className="w-6" aria-hidden="true" />}
                        <button
                          type="button"
                          disabled={isDisabled}
                          onClick={() => void handleSelectSeat(seatLabel)}
                          title={
                            isMineSelected
                              ? `Current seat (${seatLabel})`
                              : isOtherMine
                                ? `Assigned to another passenger in your booking`
                                : isOccupied
                                  ? `Seat ${seatLabel} is taken`
                                  : `Select seat ${seatLabel}`
                          }
                          className={`flex h-10 w-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors ${
                            isMineSelected
                              ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                              : isOtherMine
                                ? 'border-accent bg-accent-soft text-accent cursor-not-allowed'
                                : isOccupied
                                  ? 'border-border bg-surface-muted text-text-subtle cursor-not-allowed opacity-65'
                                  : 'border-border bg-surface text-text hover:border-primary hover:bg-primary-soft cursor-pointer'
                          }`}
                        >
                          {busySeat === seatLabel ? '…' : seatLabel}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
