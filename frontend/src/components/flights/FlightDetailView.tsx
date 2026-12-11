'use client';

import Image from 'next/image';
import Link from 'next/link';
import * as React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Info,
  Luggage,
  Plane,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
} from '@/components/ui';
import { FavouriteButton } from '@/components/favourites/FavouriteButton';
import { getFlightStatusVariant } from '@/config/theme';
import { resolveAssetUrl } from '@/lib/api/client';
import {
  buildFlightCheckoutUrl,
  estimatePartyFare,
  formatCabinName,
  formatCurrencyAmount,
  formatDurationLabel,
  formatLocalAirportTimestamp,
  type FlightDetailContextParams,
  type FlightDetailsResponse,
} from '@/lib/api/flight-details';
import { CabinClass, FavouriteTargetType, FlightStatus } from '@/types/enums';

interface FlightDetailViewProps {
  flight: FlightDetailsResponse;
  context: FlightDetailContextParams;
}

export function FlightDetailView({ flight, context }: FlightDetailViewProps) {
  const [adults, setAdults] = React.useState(Math.max(1, context.adults));
  const [children, setChildren] = React.useState(Math.max(0, context.children));
  const [infants, setInfants] = React.useState(
    Math.min(Math.max(0, context.infants), Math.max(1, context.adults)),
  );

  const initialCabin = React.useMemo(() => {
    const requested = context.cabin as CabinClass | undefined;
    if (requested && flight.cabins.some((c) => c.cabinClass === requested)) {
      return requested;
    }
    const firstAvailable = flight.cabins.find((c) => c.availableSeats > 0);
    return firstAvailable?.cabinClass ?? flight.cabins[0]?.cabinClass ?? CabinClass.ECONOMY;
  }, [context.cabin, flight.cabins]);

  const [selectedCabinClass, setSelectedCabinClass] = React.useState<CabinClass>(initialCabin);

  const selectedCabin =
    flight.cabins.find((c) => c.cabinClass === selectedCabinClass) ?? flight.cabins[0] ?? null;

  const dep = formatLocalAirportTimestamp(flight.departureTime);
  const arr = formatLocalAirportTimestamp(flight.arrivalTime);
  const logoSrc = resolveAssetUrl(flight.airline.logoUrl);

  const seatsNeeded = adults + children;
  const partyValid = adults >= 1 && infants <= adults;
  const isFlightBookable =
    flight.airline.isActive &&
    flight.status === FlightStatus.SCHEDULED &&
    selectedCabin !== null &&
    selectedCabin.availableSeats >= seatsNeeded &&
    partyValid;

  const estimatedTotal = selectedCabin
    ? estimatePartyFare(selectedCabin.basePrice, adults, children, infants)
    : 0;

  const stopsLabel =
    flight.stopsCount === 0
      ? 'Nonstop'
      : flight.stopsCount === 1
        ? '1 stop'
        : `${flight.stopsCount} stops`;

  const sortedCancellationTiers = [...(flight.airline.cancellationPolicy?.tiers ?? [])].sort(
    (a, b) => b.daysBeforeDeparture - a.daysBeforeDeparture,
  );

  const baggage = flight.airline.baggagePolicy;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/flights"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to flight search
        </Link>
        <div className="flex items-center gap-2">
          <FavouriteButton
            targetType={FavouriteTargetType.FLIGHT}
            targetId={flight.id}
            label="Save Flight"
          />
          <Badge variant={getFlightStatusVariant(flight.status)}>{flight.status}</Badge>
        </div>
      </div>

      {!flight.airline.isActive && (
        <Alert variant="warning" title="Airline temporarily unavailable">
          {flight.airline.name} is currently inactive. New bookings are disabled until an
          administrator reactivates the airline.
        </Alert>
      )}

      {flight.status !== FlightStatus.SCHEDULED && (
        <Alert variant="danger" title="Flight not available for booking">
          This flight has status <strong>{flight.status}</strong> and cannot accept new bookings.
        </Alert>
      )}

      {/* Flight Summary Card */}
      <Card>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            {logoSrc ? (
              <Image
                src={logoSrc}
                alt={`${flight.airline.name} logo`}
                width={56}
                height={56}
                className="h-14 w-14 rounded-xl border border-border bg-surface object-contain p-1.5"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-base font-bold text-primary">
                {flight.airline.iataCode}
              </div>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-text">{flight.flightNumber}</h1>
                <Badge variant="primary">{flight.airline.iataCode}</Badge>
                {flight.aircraftType && <Badge variant="neutral">{flight.aircraftType}</Badge>}
              </div>
              <p className="text-sm font-medium text-text-muted">{flight.airline.name}</p>
              {flight.airline.description && (
                <p className="max-w-xl text-xs text-text-subtle">{flight.airline.description}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" />
              Duration: <strong className="text-text">{formatDurationLabel(flight.durationMinutes)}</strong>
            </span>
            <Badge variant={flight.stopsCount === 0 ? 'success' : 'warning'}>{stopsLabel}</Badge>
          </div>
        </div>

        {/* Route Timeline with IANA Timezones */}
        <div className="mt-6 grid gap-4 rounded-xl border border-border bg-surface-muted p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:p-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">
              Departure
            </p>
            <p className="text-3xl font-bold text-text">{dep.timeLabel}</p>
            <p className="text-sm font-semibold text-primary">
              {flight.departureAirport.iataCode} — {flight.departureAirport.name}
            </p>
            <p className="text-xs text-text-muted">
              {flight.departureAirport.cityName ? `${flight.departureAirport.cityName} · ` : ''}
              {dep.dateLabel}
            </p>
            <p className="inline-flex items-center gap-1 text-xs text-text-subtle">
              <Globe className="h-3.5 w-3.5" />
              {flight.departureAirport.timezone} ({dep.offsetLabel})
            </p>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <span className="text-xs font-medium text-text-muted">
              {formatDurationLabel(flight.durationMinutes)}
            </span>
            <div className="my-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="h-px w-16 bg-border-strong sm:w-24" />
              <Plane className="h-4 w-4 text-primary" />
            </div>
            <span className="text-xs text-text-subtle">{stopsLabel}</span>
          </div>

          <div className="space-y-1 sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-subtle">
              Arrival
            </p>
            <p className="text-3xl font-bold text-text">{arr.timeLabel}</p>
            <p className="text-sm font-semibold text-primary">
              {flight.arrivalAirport.iataCode} — {flight.arrivalAirport.name}
            </p>
            <p className="text-xs text-text-muted">
              {flight.arrivalAirport.cityName ? `${flight.arrivalAirport.cityName} · ` : ''}
              {arr.dateLabel}
            </p>
            <p className="inline-flex items-center gap-1 text-xs text-text-subtle sm:justify-end">
              <Globe className="h-3.5 w-3.5" />
              {flight.arrivalAirport.timezone} ({arr.offsetLabel})
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cabins & Policies (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Cabin Availability & Fares</CardTitle>
              <CardDescription>
                Select your preferred cabin class. Seat availability reflects real-time inventory.
              </CardDescription>
            </CardHeader>

            {flight.cabins.length === 0 ? (
              <EmptyState
                icon={<Plane className="h-6 w-6" />}
                title="No cabins configured"
                description="This flight does not have active cabin inventory available for booking yet."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {flight.cabins.map((cabin) => {
                  const isSelected = selectedCabin?.id === cabin.id;
                  const enoughSeats = cabin.availableSeats >= seatsNeeded;
                  return (
                    <button
                      key={cabin.id}
                      type="button"
                      onClick={() => setSelectedCabinClass(cabin.cabinClass)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-primary bg-primary-soft ring-2 ring-primary/20'
                          : 'border-border bg-surface hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-bold text-text">
                            {formatCabinName(cabin.cabinClass)}
                          </p>
                          <p className="text-xs text-text-muted">
                            {cabin.availableSeats} seat{cabin.availableSeats === 1 ? '' : 's'} left
                          </p>
                        </div>
                        {isSelected && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />}
                      </div>

                      <div className="mt-4 space-y-2 border-t border-border pt-3">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-text-muted">Base fare / adult</span>
                          <span className="text-lg font-bold text-text">
                            {formatCurrencyAmount(cabin.basePrice, cabin.currency)}
                          </span>
                        </div>
                        <p className="flex items-center gap-1.5 text-xs text-text-muted">
                          <Luggage className="h-3.5 w-3.5 text-primary" />
                          {cabin.checkedBagsIncluded} checked bag
                          {cabin.checkedBagsIncluded === 1 ? '' : 's'} (up to{' '}
                          {cabin.checkedBagMaxWeightKg} kg each)
                        </p>
                        {!enoughSeats && (
                          <Badge variant="danger">
                            Needs {seatsNeeded} seat{seatsNeeded === 1 ? '' : 's'}
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Baggage & Cancellation Policies */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Luggage className="h-5 w-5 text-primary" />
                  <CardTitle>Baggage Policy</CardTitle>
                </div>
                <CardDescription>
                  Carry-on, checked allowances, and extra baggage fees for {flight.airline.name}.
                </CardDescription>
              </CardHeader>

              {baggage ? (
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">Carry-on included</dt>
                    <dd className="font-medium text-text">
                      {baggage.carryOnBagsIncluded ?? 1}{' '}
                      {(baggage.carryOnBagsIncluded ?? 1) === 1 ? 'bag' : 'bags'} (
                      {baggage.carryOnMaxWeightKg ?? 7} kg)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-text-muted">Standard checked bags</dt>
                    <dd className="font-medium text-text">
                      {selectedCabin?.checkedBagsIncluded ?? baggage.checkedBagsIncluded ?? 1}{' '}
                      {(selectedCabin?.checkedBagsIncluded ?? baggage.checkedBagsIncluded ?? 1) === 1
                        ? 'bag'
                        : 'bags'}{' '}
                      ({selectedCabin?.checkedBagMaxWeightKg ?? baggage.checkedBagMaxWeightKg ?? 23}{' '}
                      kg)
                    </dd>
                  </div>
                  {baggage.extraBagFee !== undefined && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-text-muted">Extra bag fee</dt>
                      <dd className="font-medium text-text">
                        {formatCurrencyAmount(baggage.extraBagFee, baggage.currency ?? 'USD')}
                      </dd>
                    </div>
                  )}
                  {baggage.maxExtraBagsPerPassenger !== undefined && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-text-muted">Max extra bags / passenger</dt>
                      <dd className="font-medium text-text">{baggage.maxExtraBagsPerPassenger}</dd>
                    </div>
                  )}
                  {baggage.overweightFeePerKg !== undefined && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-text-muted">Overweight fee / kg</dt>
                      <dd className="font-medium text-text">
                        {formatCurrencyAmount(baggage.overweightFeePerKg, baggage.currency ?? 'USD')}
                      </dd>
                    </div>
                  )}
                  {baggage.notes && (
                    <p className="mt-2 rounded-lg bg-surface-muted p-2.5 text-xs text-text-muted">
                      {baggage.notes}
                    </p>
                  )}
                </dl>
              ) : (
                <p className="text-sm text-text-muted">
                  Standard airline baggage allowances apply.
                </p>
              )}
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <CardTitle>Cancellation Policy</CardTitle>
                </div>
                <CardDescription>
                  Refund percentages calculated from days remaining before departure.
                </CardDescription>
              </CardHeader>

              {sortedCancellationTiers.length > 0 ? (
                <ul className="space-y-2 text-sm">
                  {sortedCancellationTiers.map((tier) => (
                    <li
                      key={tier.daysBeforeDeparture}
                      className="flex items-center justify-between rounded-lg border border-border bg-surface-muted px-3 py-2"
                    >
                      <span className="text-text-muted">
                        {tier.daysBeforeDeparture === 0
                          ? 'Same day / up to departure'
                          : `${tier.daysBeforeDeparture}+ days before departure`}
                      </span>
                      <Badge variant={tier.refundPercentage >= 50 ? 'success' : 'warning'}>
                        {tier.refundPercentage}% refund
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <Alert variant="info" title="Policy snapshot at checkout">
                  Exact cancellation refund rules are locked into your booking policy snapshot
                  before payment.
                </Alert>
              )}
            </Card>
          </div>
        </div>

        {/* Party & Checkout Handoff Sidebar */}
        <div className="space-y-4">
          <Card className="sticky top-24 space-y-5">
            <CardHeader className="mb-0">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle>Book This Flight</CardTitle>
              </div>
              <CardDescription>
                Review passengers and cabin before starting your 10-minute seat hold.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-3 gap-2.5">
              <Input
                label="Adults"
                type="number"
                min={1}
                max={9}
                value={String(adults)}
                onChange={(e) => {
                  const next = Math.max(1, Math.min(9, Number.parseInt(e.target.value || '1', 10) || 1));
                  setAdults(next);
                  if (infants > next) setInfants(next);
                }}
              />
              <Input
                label="Children"
                type="number"
                min={0}
                max={9}
                value={String(children)}
                onChange={(e) =>
                  setChildren(Math.max(0, Math.min(9, Number.parseInt(e.target.value || '0', 10) || 0)))
                }
              />
              <Input
                label="Infants"
                type="number"
                min={0}
                max={adults}
                value={String(infants)}
                onChange={(e) =>
                  setInfants(
                    Math.max(0, Math.min(adults, Number.parseInt(e.target.value || '0', 10) || 0)),
                  )
                }
              />
            </div>

            {!partyValid && (
              <Alert variant="danger">Infants cannot outnumber adults.</Alert>
            )}

            {selectedCabin && (
              <div className="space-y-2 rounded-xl border border-border bg-surface-muted p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-muted">Selected cabin</span>
                  <span className="font-semibold text-text">
                    {formatCabinName(selectedCabin.cabinClass)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Seats required</span>
                  <span className="font-medium text-text">
                    {seatsNeeded} ({selectedCabin.availableSeats} available)
                  </span>
                </div>
                {infants > 0 && (
                  <div className="flex justify-between text-xs text-text-subtle">
                    <span>Infants (10% fare, lap seat)</span>
                    <span>{infants}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2.5 text-base font-bold text-text">
                  <span>Estimated fare</span>
                  <span>{formatCurrencyAmount(estimatedTotal, selectedCabin.currency)}</span>
                </div>
              </div>
            )}

            {selectedCabin && selectedCabin.availableSeats < seatsNeeded && (
              <Alert variant="warning">
                Only {selectedCabin.availableSeats} seats remain in{' '}
                {formatCabinName(selectedCabin.cabinClass)}. Reduce passengers or choose another
                cabin.
              </Alert>
            )}

            {context.returnFlightId && (
              <Alert variant="info" className="text-xs">
                <span className="inline-flex items-center gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  Your selected return leg will be carried into checkout automatically.
                </span>
              </Alert>
            )}

            {isFlightBookable && selectedCabin ? (
              <Link
                href={buildFlightCheckoutUrl({
                  flightId: flight.id,
                  cabin: selectedCabin.cabinClass,
                  adults,
                  children,
                  infants,
                  returnFlightId: context.returnFlightId,
                  returnCabin: context.returnCabin,
                })}
                className="block"
              >
                <Button variant="accent" size="lg" fullWidth>
                  Continue to Booking
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <Button variant="accent" size="lg" fullWidth disabled>
                Booking Unavailable
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
