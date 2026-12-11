'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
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
  ErrorBanner,
  Input,
  PageLoading,
  Select,
  useToast,
} from '@/components/ui';
import { HoldCountdown } from '@/components/bookings/flights/HoldCountdown';
import {
  PassengerFormCard,
  type PassengerFormValues,
} from '@/components/bookings/flights/PassengerFormCard';
import {
  createFlightBooking,
  formatAirportTimeDisplay,
  formatCabinLabel,
  formatDuration,
  formatMoney,
  getFlightDetails,
  holdFlightSeats,
  type FlightHoldResponse,
  type PassengerDetailsInput,
  type PassengerGender,
  type PublicFlightDetails,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';
import { CabinClass, PassengerType, TripType } from '@/types/enums';

const VALID_CABINS = new Set<string>(Object.values(CabinClass));
const NAME_REGEX = /^[\p{L}][\p{L} '.-]*$/u;
const PASSPORT_REGEX = /^[A-Za-z0-9]{5,20}$/;
const NATIONALITY_REGEX = /^[A-Za-z]{2,3}$/;

function parsePositiveInt(raw: string | null, fallback: number, min: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return parsed;
}

function buildInitialPassengers(
  adults: number,
  children: number,
  infants: number,
): PassengerFormValues[] {
  const list: PassengerFormValues[] = [];
  const pushMany = (count: number, type: PassengerType) => {
    for (let i = 0; i < count; i += 1) {
      list.push({
        firstName: '',
        lastName: '',
        type,
        dateOfBirth: '',
        gender: 'FEMALE',
        passportNumber: '',
        passportExpiry: '',
        nationality: 'EG',
        extraBaggageCount: '0',
        extraBaggageWeightKg: '',
      });
    }
  };
  pushMany(adults, PassengerType.ADULT);
  pushMany(children, PassengerType.CHILD);
  pushMany(infants, PassengerType.INFANT);
  return list;
}

export function FlightCheckoutWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const flightId = searchParams.get('flightId')?.trim() || '';
  const returnFlightId = searchParams.get('returnFlightId')?.trim() || '';
  const rawCabin = searchParams.get('cabin')?.trim().toUpperCase() || '';
  const rawReturnCabin = searchParams.get('returnCabin')?.trim().toUpperCase() || '';
  const initialAdults = parsePositiveInt(searchParams.get('adults'), 1, 1);
  const initialChildren = parsePositiveInt(searchParams.get('children'), 0, 0);
  const initialInfants = parsePositiveInt(searchParams.get('infants'), 0, 0);

  const [outboundFlight, setOutboundFlight] = React.useState<PublicFlightDetails | null>(null);
  const [returnFlight, setReturnFlight] = React.useState<PublicFlightDetails | null>(null);
  const [isLoadingFlights, setIsLoadingFlights] = React.useState(Boolean(flightId));
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [selectedCabin, setSelectedCabin] = React.useState<CabinClass>(
    VALID_CABINS.has(rawCabin) ? (rawCabin as CabinClass) : CabinClass.ECONOMY,
  );
  const [selectedReturnCabin, setSelectedReturnCabin] = React.useState<CabinClass>(
    VALID_CABINS.has(rawReturnCabin)
      ? (rawReturnCabin as CabinClass)
      : VALID_CABINS.has(rawCabin)
        ? (rawCabin as CabinClass)
        : CabinClass.ECONOMY,
  );

  const [adults, setAdults] = React.useState(initialAdults);
  const [children, setChildren] = React.useState(initialChildren);
  const [infants, setInfants] = React.useState(Math.min(initialInfants, initialAdults));

  const [hold, setHold] = React.useState<FlightHoldResponse | null>(null);
  const [isHolding, setIsHolding] = React.useState(false);
  const [holdError, setHoldError] = React.useState<string | null>(null);
  const [isHoldExpired, setIsHoldExpired] = React.useState(false);

  const [passengers, setPassengers] = React.useState<PassengerFormValues[]>([]);
  const [passengerErrors, setPassengerErrors] = React.useState<
    Array<Partial<Record<keyof PassengerFormValues, string>>>
  >([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const loadFlights = React.useCallback(async () => {
    if (!flightId) {
      setIsLoadingFlights(false);
      return;
    }
    setIsLoadingFlights(true);
    setLoadError(null);
    try {
      const [outData, retData] = await Promise.all([
        getFlightDetails(flightId),
        returnFlightId ? getFlightDetails(returnFlightId) : Promise.resolve(null),
      ]);
      setOutboundFlight(outData);
      setReturnFlight(retData);

      if (outData.cabins.length > 0 && !outData.cabins.some((c) => c.cabinClass === selectedCabin)) {
        setSelectedCabin(outData.cabins[0].cabinClass);
      }
      if (
        retData &&
        retData.cabins.length > 0 &&
        !retData.cabins.some((c) => c.cabinClass === selectedReturnCabin)
      ) {
        setSelectedReturnCabin(retData.cabins[0].cabinClass);
      }
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Unable to load flight details for checkout.'));
    } finally {
      setIsLoadingFlights(false);
    }
  }, [flightId, returnFlightId, selectedCabin, selectedReturnCabin]);

  React.useEffect(() => {
    void loadFlights();
  }, [loadFlights]);

  const activeOutboundCabin = React.useMemo(
    () => outboundFlight?.cabins.find((c) => c.cabinClass === selectedCabin) ?? null,
    [outboundFlight, selectedCabin],
  );
  const activeReturnCabin = React.useMemo(
    () => returnFlight?.cabins.find((c) => c.cabinClass === selectedReturnCabin) ?? null,
    [returnFlight, selectedReturnCabin],
  );

  const seatsRequired = adults + children;
  const legCount = returnFlight ? 2 : 1;
  const currency = hold?.currency || activeOutboundCabin?.currency || 'USD';

  const estimatedBaseFare = React.useMemo(() => {
    const outPrice = activeOutboundCabin?.basePrice ?? 0;
    const retPrice = activeReturnCabin?.basePrice ?? 0;
    const perSeated = outPrice + retPrice;
    const perInfant = (outPrice + retPrice) * 0.1;
    return seatsRequired * perSeated + infants * perInfant;
  }, [activeOutboundCabin, activeReturnCabin, seatsRequired, infants]);

  const estimatedExtraBagFee = React.useMemo(() => {
    const outFee = outboundFlight?.airline?.baggagePolicy?.extraBagFee ?? 0;
    const retFee = returnFlight?.airline?.baggagePolicy?.extraBagFee ?? 0;
    const totalPerBag = outFee + (returnFlight ? retFee : 0);
    return passengers.reduce((sum, p) => {
      if (p.type === PassengerType.INFANT) return sum;
      const count = Math.max(0, Number.parseInt(p.extraBaggageCount, 10) || 0);
      return sum + count * totalPerBag;
    }, 0);
  }, [outboundFlight, returnFlight, passengers]);

  const handlePlaceHold = async (e: React.FormEvent) => {
    e.preventDefault();
    setHoldError(null);

    if (adults < 1) {
      setHoldError('At least one adult passenger is required.');
      return;
    }
    if (infants > adults) {
      setHoldError('Infants cannot outnumber adults.');
      return;
    }

    setIsHolding(true);
    try {
      const legs = [{ flightId, cabinClass: selectedCabin }];
      if (returnFlightId) {
        legs.push({ flightId: returnFlightId, cabinClass: selectedReturnCabin });
      }
      const createdHold = await holdFlightSeats({
        tripType: returnFlightId ? TripType.ROUND_TRIP : TripType.ONE_WAY,
        legs,
        adults,
        children,
        infants,
      });
      setHold(createdHold);
      setIsHoldExpired(false);
      setPassengers(
        buildInitialPassengers(
          createdHold.passengerCounts.adults,
          createdHold.passengerCounts.children,
          createdHold.passengerCounts.infants,
        ),
      );
      setPassengerErrors([]);
      setSubmitError(null);
      toast({
        title: `Seats held (${createdHold.bookingReference})`,
        description: 'Complete passenger details before the 10-minute timer expires.',
        variant: 'success',
      });
    } catch (err) {
      setHoldError(
        getErrorMessage(
          err,
          'Could not hold seats. Please check seat availability and try again.',
        ),
      );
    } finally {
      setIsHolding(false);
    }
  };

  const handlePassengerChange = (
    index: number,
    field: keyof PassengerFormValues,
    value: string,
  ) => {
    setPassengers((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
    setPassengerErrors((prev) => {
      if (!prev[index]?.[field]) return prev;
      const next = [...prev];
      next[index] = { ...next[index], [field]: undefined };
      return next;
    });
  };

  const validatePassengers = (): boolean => {
    const nextErrors: Array<Partial<Record<keyof PassengerFormValues, string>>> = passengers.map(
      (p) => {
        const err: Partial<Record<keyof PassengerFormValues, string>> = {};
        if (!p.firstName.trim() || !NAME_REGEX.test(p.firstName.trim())) {
          err.firstName = 'Enter a valid first name (letters, spaces, hyphens, apostrophes).';
        }
        if (!p.lastName.trim() || !NAME_REGEX.test(p.lastName.trim())) {
          err.lastName = 'Enter a valid last name (letters, spaces, hyphens, apostrophes).';
        }
        if (!p.dateOfBirth) {
          err.dateOfBirth = 'Date of birth is required.';
        }
        if (!PASSPORT_REGEX.test(p.passportNumber.trim())) {
          err.passportNumber = 'Passport number must be 5–20 letters or digits.';
        }
        if (!p.passportExpiry) {
          err.passportExpiry = 'Passport expiry date is required.';
        }
        if (!NATIONALITY_REGEX.test(p.nationality.trim())) {
          err.nationality = 'Use a 2- or 3-letter country code (e.g., EG, US).';
        }
        const bagCount = Number.parseInt(p.extraBaggageCount || '0', 10);
        if (p.type !== PassengerType.INFANT && (Number.isNaN(bagCount) || bagCount < 0)) {
          err.extraBaggageCount = 'Extra bags must be 0 or greater.';
        }
        if (p.type !== PassengerType.INFANT && bagCount > 0 && p.extraBaggageWeightKg.trim()) {
          const weight = Number(p.extraBaggageWeightKg);
          const maxW = activeOutboundCabin?.checkedBagMaxWeightKg;
          if (!Number.isFinite(weight) || weight <= 0) {
            err.extraBaggageWeightKg = 'Enter a positive weight in kg.';
          } else if (maxW && weight > maxW) {
            err.extraBaggageWeightKg = `Weight cannot exceed ${maxW} kg per bag.`;
          }
        }
        return err;
      },
    );

    setPassengerErrors(nextErrors);
    return nextErrors.every((entry) => Object.keys(entry).length === 0);
  };

  const handleSubmitPassengers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hold || isHoldExpired) return;
    setSubmitError(null);

    if (!validatePassengers()) {
      setSubmitError('Please fix the highlighted passenger fields before continuing.');
      return;
    }

    const payloadPassengers: PassengerDetailsInput[] = passengers.map((p) => {
      const extraCount =
        p.type === PassengerType.INFANT ? 0 : Math.max(0, Number.parseInt(p.extraBaggageCount, 10) || 0);
      const entry: PassengerDetailsInput = {
        firstName: p.firstName.trim(),
        lastName: p.lastName.trim(),
        type: p.type,
        dateOfBirth: p.dateOfBirth,
        gender: p.gender as PassengerGender,
        passportNumber: p.passportNumber.trim(),
        passportExpiry: p.passportExpiry,
        nationality: p.nationality.trim().toUpperCase(),
        extraBaggageCount: extraCount,
      };
      if (extraCount > 0 && p.extraBaggageWeightKg.trim()) {
        entry.extraBaggageWeightKg = Number(p.extraBaggageWeightKg);
      }
      return entry;
    });

    setIsSubmitting(true);
    try {
      const booking = await createFlightBooking({
        bookingId: hold.id,
        passengers: payloadPassengers,
      });
      toast({
        title: 'Passenger details saved',
        description: 'Proceeding to policy review and payment.',
        variant: 'success',
      });
      router.push(`/bookings/flight/${encodeURIComponent(booking.id)}/pay`);
    } catch (err) {
      setSubmitError(
        getErrorMessage(err, 'Could not submit passenger details. Please verify your entries.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!flightId) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="No flight selected for checkout"
          description="Choose a flight and cabin class from flight search first, then continue to checkout to hold seats and enter passenger details."
          action={
            <Link href="/flights">
              <Button variant="primary">Browse Flights</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (isLoadingFlights) {
    return <PageLoading message="Loading flight details and cabin availability..." />;
  }

  if (loadError || !outboundFlight) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to start flight checkout"
          message={loadError || 'Flight not found.'}
          onRetry={() => void loadFlights()}
        />
        <Link href="/flights">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Flights
          </Button>
        </Link>
      </div>
    );
  }

  const maxBagWeightKg = activeOutboundCabin?.checkedBagMaxWeightKg;
  const extraBagFee = outboundFlight.airline?.baggagePolicy?.extraBagFee;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/flights/${encodeURIComponent(flightId)}`}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Flight Details
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">Flight Booking Checkout</h1>
          <p className="mt-1 text-sm text-text-muted">
            Step {hold ? '2' : '1'} of 3 —{' '}
            {hold
              ? 'Enter passenger & baggage details before your 10-minute seat hold expires.'
              : 'Select passengers and place an atomic 10-minute seat hold.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <Badge variant={hold ? 'success' : 'primary'}>1. Seat Hold</Badge>
          <span className="text-text-subtle">→</span>
          <Badge variant={hold ? 'primary' : 'neutral'}>2. Passengers</Badge>
          <span className="text-text-subtle">→</span>
          <Badge variant="neutral">3. Policies & Pay</Badge>
        </div>
      </div>

      {hold && (
        <HoldCountdown
          expiresAt={hold.holdExpiresAt}
          onExpire={() => setIsHoldExpired(true)}
          label={`Booking ${hold.bookingReference} — seat hold expires in`}
        />
      )}

      {isHoldExpired && (
        <Alert variant="danger" title="Your 10-minute seat hold has expired">
          <p>
            The held seats have been automatically released. Place a fresh hold to restart checkout.
          </p>
          <div className="mt-3">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setHold(null);
                setIsHoldExpired(false);
                setPassengers([]);
                setSubmitError(null);
              }}
            >
              Start a New Hold
            </Button>
          </div>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {!hold ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Cabin & Passenger Selection
                </CardTitle>
                <CardDescription>
                  Seats are locked atomically for 10 minutes. Infants under 2 do not occupy a seat
                  and pay 10% of the cabin fare per leg.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handlePlaceHold} className="space-y-5">
                <ErrorBanner message={holdError} title="Seat hold failed" />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Outbound Cabin Class"
                    value={selectedCabin}
                    onChange={(e) => setSelectedCabin(e.target.value as CabinClass)}
                    options={outboundFlight.cabins.map((c) => ({
                      value: c.cabinClass,
                      label: `${formatCabinLabel(c.cabinClass)} — ${formatMoney(c.basePrice, c.currency)} (${c.availableSeats} left)`,
                      disabled: c.availableSeats <= 0,
                    }))}
                  />

                  {returnFlight && (
                    <Select
                      label="Return Cabin Class"
                      value={selectedReturnCabin}
                      onChange={(e) => setSelectedReturnCabin(e.target.value as CabinClass)}
                      options={returnFlight.cabins.map((c) => ({
                        value: c.cabinClass,
                        label: `${formatCabinLabel(c.cabinClass)} — ${formatMoney(c.basePrice, c.currency)} (${c.availableSeats} left)`,
                        disabled: c.availableSeats <= 0,
                      }))}
                    />
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Adults (12+)"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={adults}
                    onChange={(e) => {
                      const next = Math.max(1, Number.parseInt(e.target.value, 10) || 1);
                      setAdults(next);
                      if (infants > next) setInfants(next);
                    }}
                  />
                  <Input
                    label="Children (2–11)"
                    type="number"
                    min={0}
                    max={20}
                    value={children}
                    onChange={(e) =>
                      setChildren(Math.max(0, Number.parseInt(e.target.value, 10) || 0))
                    }
                  />
                  <Input
                    label="Infants (Under 2)"
                    type="number"
                    min={0}
                    max={adults}
                    value={infants}
                    hint="Cannot exceed adults"
                    onChange={(e) =>
                      setInfants(Math.max(0, Math.min(adults, Number.parseInt(e.target.value, 10) || 0)))
                    }
                  />
                </div>

                {activeOutboundCabin && seatsRequired > activeOutboundCabin.availableSeats && (
                  <Alert variant="warning" title="Insufficient seats in selected cabin">
                    Only {activeOutboundCabin.availableSeats} seat(s) remain in{' '}
                    {formatCabinLabel(activeOutboundCabin.cabinClass)}, but your selection requires{' '}
                    {seatsRequired}.
                  </Alert>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-xs text-text-muted">
                    Holding <strong className="text-text">{seatsRequired}</strong> seat
                    {seatsRequired !== 1 ? 's' : ''}
                    {infants > 0 ? ` + ${infants} lap infant${infants !== 1 ? 's' : ''}` : ''}
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={isHolding}
                    disabled={
                      outboundFlight.cabins.length === 0 ||
                      (activeOutboundCabin ? seatsRequired > activeOutboundCabin.availableSeats : false)
                    }
                  >
                    Hold Seats (10 Min)
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <form onSubmit={handleSubmitPassengers} className="space-y-5">
              <ErrorBanner message={submitError} title="Could not save passenger details" />

              {passengers.map((passenger, idx) => (
                <PassengerFormCard
                  key={`${passenger.type}-${idx}`}
                  index={idx}
                  values={passenger}
                  errors={passengerErrors[idx]}
                  maxBagWeightKg={maxBagWeightKg}
                  extraBagFee={extraBagFee}
                  currency={currency}
                  legCount={legCount}
                  disabled={isHoldExpired || isSubmitting}
                  onChange={handlePassengerChange}
                />
              ))}

              <Card className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs text-text-muted">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>
                    Next step: review airline policies and complete Stripe test-mode payment.
                  </span>
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isSubmitting}
                  disabled={isHoldExpired}
                >
                  Continue to Policies & Payment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Card>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Plane className="h-4 w-4 text-primary" />
                Flight Summary
              </CardTitle>
              <CardDescription>
                {returnFlight ? 'Round-Trip Itinerary' : 'One-Way Itinerary'}
              </CardDescription>
            </CardHeader>

            <div className="space-y-3 border-t border-border pt-3 text-sm">
              {[
                { label: 'Outbound', flight: outboundFlight, cabin: selectedCabin },
                ...(returnFlight
                  ? [{ label: 'Return', flight: returnFlight, cabin: selectedReturnCabin }]
                  : []),
              ].map(({ label, flight, cabin }) => (
                <div key={flight.id} className="rounded-lg border border-border bg-bg p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {label} • {flight.flightNumber}
                    </span>
                    <Badge variant="neutral">{formatCabinLabel(cabin)}</Badge>
                  </div>
                  <p className="font-semibold text-text">
                    {flight.departureAirport.iataCode} → {flight.arrivalAirport.iataCode}
                  </p>
                  <p className="text-xs text-text-muted">
                    {flight.airline.name} • {formatDuration(flight.durationMinutes)}
                  </p>
                  <div className="pt-1 text-xs text-text-muted space-y-0.5">
                    <p>
                      Departs:{' '}
                      <span className="text-text">
                        {formatAirportTimeDisplay(
                          flight.departureTime,
                          flight.departureAirport.timezone,
                        )}
                      </span>
                    </p>
                    <p>
                      Arrives:{' '}
                      <span className="text-text">
                        {formatAirportTimeDisplay(
                          flight.arrivalTime,
                          flight.arrivalAirport.timezone,
                        )}
                      </span>
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {activeOutboundCabin && (
              <div className="rounded-lg border border-border bg-surface-muted/40 p-3 text-xs text-text-muted space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-text">
                  <Luggage className="h-3.5 w-3.5 text-primary" />
                  Included Checked Baggage
                </p>
                <p>
                  {activeOutboundCabin.checkedBagsIncluded} bag(s) up to{' '}
                  {activeOutboundCabin.checkedBagMaxWeightKg} kg per seated passenger.
                </p>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-3 text-sm">
              <div className="flex items-center justify-between text-text-muted">
                <span>
                  Base fare ({seatsRequired} seat{seatsRequired !== 1 ? 's' : ''}
                  {infants > 0 ? `, ${infants} infant${infants !== 1 ? 's' : ''}` : ''})
                </span>
                <span className="font-medium text-text">
                  {formatMoney(hold ? hold.baseFareTotal : estimatedBaseFare, currency)}
                </span>
              </div>
              {hold && estimatedExtraBagFee > 0 && (
                <div className="flex items-center justify-between text-text-muted">
                  <span>Estimated extra baggage</span>
                  <span className="font-medium text-text">
                    {formatMoney(estimatedExtraBagFee, currency)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-border pt-2 text-base font-bold text-text">
                <span>{hold ? 'Estimated Total' : 'Hold Total'}</span>
                <span className="text-primary">
                  {formatMoney(
                    (hold ? hold.totalPrice : estimatedBaseFare) +
                      (hold ? estimatedExtraBagFee : 0),
                    currency,
                  )}
                </span>
              </div>
            </div>

            {hold && (
              <div className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-xs font-medium text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Reference: {hold.bookingReference}</span>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
