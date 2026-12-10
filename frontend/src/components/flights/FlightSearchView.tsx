'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Luggage,
  Plane,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { AirportAutocomplete } from '@/components/flights/AirportAutocomplete';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Pagination,
  Select,
} from '@/components/ui';
import { useCountries } from '@/hooks/useReferenceData';
import { resolveAssetUrl } from '@/lib/api/client';
import {
  flightCheckoutHref,
  flightDetailsHref,
  flightSearchHref,
  formatAirportSummary,
  formatFlightCabin,
  formatFlightDuration,
  formatFlightMoney,
  parseAirportLocalIso,
  validateFlightSearch,
  type FlightSearchErrors,
  type FlightSearchForm,
  type FlightSearchResponse,
  type FlightSearchResultItem,
} from '@/lib/api/flights';
import { CabinClass, TripType } from '@/types/enums';
import type { AirportItem } from '@/types/reference';

interface FlightSearchViewProps {
  query: FlightSearchForm;
  results: FlightSearchResponse | null;
  error: string | null;
  initialErrors: FlightSearchErrors;
  searched: boolean;
  originAirport: AirportItem | null;
  destinationAirport: AirportItem | null;
}

function LegResultCard({
  item,
  originCode,
  destinationCode,
  originTimezone,
  destinationTimezone,
  isSelected,
  selectLabel,
  onSelect,
  detailsHref,
  showSelectButton,
}: {
  item: FlightSearchResultItem;
  originCode: string;
  destinationCode: string;
  originTimezone?: string;
  destinationTimezone?: string;
  isSelected: boolean;
  selectLabel: string;
  onSelect?: () => void;
  detailsHref: string;
  showSelectButton: boolean;
}) {
  const dep = parseAirportLocalIso(item.departureTime);
  const arr = parseAirportLocalIso(item.arrivalTime);
  const logoSrc = resolveAssetUrl(item.airline.logoUrl);
  const stopsText =
    item.stopsCount === 0
      ? 'Nonstop'
      : item.stopsCount === 1
        ? '1 stop'
        : `${item.stopsCount} stops`;

  return (
    <Card
      className={`transition-all ${
        isSelected ? 'border-primary ring-2 ring-primary/20' : 'hover:border-border-strong'
      }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Airline & Flight */}
        <div className="flex items-center gap-3 lg:w-52 shrink-0">
          {logoSrc ? (
            <Image
              src={logoSrc}
              alt={`${item.airline.name} logo`}
              width={44}
              height={44}
              className="h-11 w-11 rounded-lg border border-border bg-surface object-contain p-1"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-sm font-bold text-primary">
              {item.airline.iataCode}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text">{item.airline.name}</p>
            <p className="text-xs text-text-muted">
              <span className="font-mono font-medium text-text">{item.flightNumber}</span>
              {' · '}
              {formatFlightCabin(item.cabin.cabinClass)}
            </p>
          </div>
        </div>

        {/* Route & Timezones */}
        <div className="grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            <p className="text-xl font-bold text-text">{dep.timeLabel}</p>
            <p className="text-xs font-semibold text-primary">{originCode}</p>
            <p className="text-xs text-text-muted">{dep.dateLabel}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-text-subtle">
              <Globe className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {originTimezone ? `${originTimezone} ` : ''}
                {dep.offsetLabel}
              </span>
            </p>
          </div>

          <div className="flex flex-col items-center px-2 text-center">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-text-muted">
              <Clock className="h-3.5 w-3.5" />
              {formatFlightDuration(item.durationMinutes)}
            </span>
            <div className="my-1.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="h-px w-14 bg-border-strong sm:w-20" />
              <Plane className="h-3.5 w-3.5 text-primary" />
            </div>
            <Badge variant={item.stopsCount === 0 ? 'success' : 'warning'}>{stopsText}</Badge>
          </div>

          <div className="text-right">
            <p className="text-xl font-bold text-text">{arr.timeLabel}</p>
            <p className="text-xs font-semibold text-primary">{destinationCode}</p>
            <p className="text-xs text-text-muted">{arr.dateLabel}</p>
            <p className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-text-subtle">
              <Globe className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {destinationTimezone ? `${destinationTimezone} ` : ''}
                {arr.offsetLabel}
              </span>
            </p>
          </div>
        </div>

        {/* Fare & Actions */}
        <div className="flex flex-col justify-between gap-3 border-t border-border pt-3 lg:w-56 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
          <div>
            <p className="text-xs text-text-muted">Total party fare</p>
            <p className="text-2xl font-bold text-text">
              {formatFlightMoney(item.partyFare, item.cabin.currency)}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-subtle">
              <span>{item.cabin.availableSeats} seats left</span>
              <span className="inline-flex items-center gap-1">
                <Luggage className="h-3.5 w-3.5" />
                {item.cabin.checkedBagsIncluded} bag{item.cabin.checkedBagsIncluded === 1 ? '' : 's'} (
                {item.cabin.checkedBagMaxWeightKg}kg)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {showSelectButton && onSelect && (
              <Button
                type="button"
                variant={isSelected ? 'primary' : 'outline'}
                size="sm"
                onClick={onSelect}
                className="flex-1"
              >
                {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                {isSelected ? 'Selected' : selectLabel}
              </Button>
            )}
            <Link href={detailsHref} className="flex-1">
              <Button type="button" variant="accent" size="sm" fullWidth>
                Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function FlightSearchView({
  query,
  results,
  error,
  initialErrors,
  searched,
  originAirport: initialOriginAirport,
  destinationAirport: initialDestAirport,
}: FlightSearchViewProps) {
  const router = useRouter();
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => setReady(true), []);

  const [form, setForm] = React.useState<FlightSearchForm>(query);
  const [errors, setErrors] = React.useState<FlightSearchErrors>(initialErrors);
  const [pending, startTransition] = React.useTransition();
  const [originAirport, setOriginAirport] = React.useState<AirportItem | null>(initialOriginAirport);
  const [destAirport, setDestAirport] = React.useState<AirportItem | null>(initialDestAirport);
  const [selectedOutbound, setSelectedOutbound] = React.useState<FlightSearchResultItem | null>(null);
  const [selectedReturn, setSelectedReturn] = React.useState<FlightSearchResultItem | null>(null);

  const { currencies } = useCountries(250);

  React.useEffect(() => {
    setForm(query);
    setErrors(initialErrors);
    setOriginAirport(initialOriginAirport);
    setDestAirport(initialDestAirport);
    setSelectedOutbound(null);
    setSelectedReturn(null);
  }, [query, initialErrors, initialOriginAirport, initialDestAirport]);

  const updateField = <K extends keyof FlightSearchForm>(key: K, value: FlightSearchForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const runSearch = (nextForm: FlightSearchForm) => {
    const withDefaultCurrency: FlightSearchForm =
      (nextForm.sort === 'price' || nextForm.minPrice !== '' || nextForm.maxPrice !== '') &&
      !nextForm.currency
        ? { ...nextForm, currency: 'USD' }
        : nextForm;

    const validation = validateFlightSearch(withDefaultCurrency);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    startTransition(() => {
      router.push(flightSearchHref(withDefaultCurrency));
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch({ ...form, page: '1' });
  };

  const handleSwapAirports = () => {
    setForm((prev) => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
    }));
    const prevOrigin = originAirport;
    setOriginAirport(destAirport);
    setDestAirport(prevOrigin);
  };

  const handleResetFilters = () => {
    const reset: FlightSearchForm = {
      ...form,
      cabinClass: '',
      maxStops: '',
      minPrice: '',
      maxPrice: '',
      currency: '',
      sort: 'departure',
      page: '1',
    };
    setForm(reset);
    if (searched) runSearch(reset);
  };

  const outboundTotalPages = results
    ? Math.max(1, Math.ceil(results.outbound.total / results.outbound.limit))
    : 1;
  const returnTotalPages = results?.return
    ? Math.max(1, Math.ceil(results.return.total / results.return.limit))
    : 1;
  const maxTotalPages = Math.max(outboundTotalPages, returnTotalPages);
  const currentPage = Number(query.page || '1');

  const isRoundTrip = query.tripType === TripType.ROUND_TRIP;

  const combinedCurrency =
    selectedOutbound &&
    selectedReturn &&
    selectedOutbound.cabin.currency === selectedReturn.cabin.currency
      ? selectedOutbound.cabin.currency
      : null;

  return (
    <div className="space-y-7" aria-busy={pending}>
      <header className="rounded-2xl border border-primary/15 bg-primary-soft p-6 sm:p-8">
        <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
          <Plane className="h-4 w-4" />
          Flight Discovery
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Search flights across global timezones.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted">
          Compare one-way and round-trip flights with local airport departure and arrival times,
          live cabin seat availability, and transparent party pricing.
        </p>
      </header>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={!ready} className="min-w-0 w-full space-y-5">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-text cursor-pointer">
                  <input
                    type="radio"
                    name="flightTripType"
                    checked={form.tripType === TripType.ROUND_TRIP}
                    onChange={() => updateField('tripType', TripType.ROUND_TRIP)}
                    className="accent-primary"
                  />
                  Round-trip
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-text cursor-pointer">
                  <input
                    type="radio"
                    name="flightTripType"
                    checked={form.tripType === TripType.ONE_WAY}
                    onChange={() => {
                      updateField('tripType', TripType.ONE_WAY);
                      updateField('returnDate', '');
                    }}
                    className="accent-primary"
                  />
                  One-way
                </label>
              </div>
              <span className="text-xs text-text-subtle">
                All flight times shown in each airport&apos;s local IANA timezone
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr_1fr_1fr]">
              <AirportAutocomplete
                id="flight-origin"
                label="From (Airport / IATA)"
                value={form.origin}
                error={errors.origin}
                onChangeCode={(code, ap) => {
                  updateField('origin', code);
                  if (ap) setOriginAirport(ap);
                }}
              />

              <div className="flex items-end pb-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSwapAirports}
                  aria-label="Swap origin and destination"
                  title="Swap airports"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </Button>
              </div>

              <AirportAutocomplete
                id="flight-destination"
                label="To (Airport / IATA)"
                placeholder="e.g. LHR or London"
                value={form.destination}
                error={errors.destination}
                onChangeCode={(code, ap) => {
                  updateField('destination', code);
                  if (ap) setDestAirport(ap);
                }}
              />

              <Input
                id="flight-departure-date"
                label="Departure Date"
                type="date"
                value={form.departureDate}
                error={errors.departureDate}
                onChange={(e) => updateField('departureDate', e.target.value)}
              />

              {form.tripType === TripType.ROUND_TRIP ? (
                <Input
                  id="flight-return-date"
                  label="Return Date"
                  type="date"
                  value={form.returnDate}
                  error={errors.returnDate}
                  onChange={(e) => updateField('returnDate', e.target.value)}
                />
              ) : (
                <Select
                  id="flight-cabin"
                  label="Cabin Class"
                  value={form.cabinClass}
                  error={errors.cabinClass}
                  onChange={(e) => updateField('cabinClass', e.target.value)}
                  options={[
                    { value: '', label: 'All Cabins' },
                    { value: CabinClass.ECONOMY, label: 'Economy' },
                    { value: CabinClass.PREMIUM_ECONOMY, label: 'Premium Economy' },
                    { value: CabinClass.BUSINESS, label: 'Business' },
                    { value: CabinClass.FIRST, label: 'First Class' },
                  ]}
                />
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Input
                id="flight-adults"
                label="Adults (12+)"
                type="number"
                min={1}
                max={9}
                value={form.adults}
                error={errors.adults}
                onChange={(e) => updateField('adults', e.target.value)}
              />
              <Input
                id="flight-children"
                label="Children (2–11)"
                type="number"
                min={0}
                max={9}
                value={form.children}
                error={errors.children}
                onChange={(e) => updateField('children', e.target.value)}
              />
              <Input
                id="flight-infants"
                label="Infants (<2)"
                type="number"
                min={0}
                max={9}
                value={form.infants}
                error={errors.infants}
                onChange={(e) => updateField('infants', e.target.value)}
              />
              {form.tripType === TripType.ROUND_TRIP && (
                <Select
                  id="flight-cabin-rt"
                  label="Cabin Class"
                  value={form.cabinClass}
                  error={errors.cabinClass}
                  onChange={(e) => updateField('cabinClass', e.target.value)}
                  options={[
                    { value: '', label: 'All Cabins' },
                    { value: CabinClass.ECONOMY, label: 'Economy' },
                    { value: CabinClass.PREMIUM_ECONOMY, label: 'Premium Economy' },
                    { value: CabinClass.BUSINESS, label: 'Business' },
                    { value: CabinClass.FIRST, label: 'First Class' },
                  ]}
                />
              )}
              <div className="flex items-end sm:col-span-2 lg:col-span-1">
                <Button type="submit" variant="accent" size="lg" fullWidth isLoading={pending}>
                  <Search className="h-4 w-4" />
                  Search Flights
                </Button>
              </div>
            </div>

            {/* Filters & Sorting */}
            <div className="border-t border-border pt-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters & Sorting
                </span>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <Select
                  id="flight-max-stops"
                  label="Stops"
                  value={form.maxStops}
                  error={errors.maxStops}
                  onChange={(e) => updateField('maxStops', e.target.value)}
                  options={[
                    { value: '', label: 'Any stops' },
                    { value: '0', label: 'Nonstop only' },
                    { value: '1', label: 'Up to 1 stop' },
                    { value: '2', label: 'Up to 2 stops' },
                  ]}
                />
                <Input
                  id="flight-min-price"
                  label="Min Party Fare"
                  type="number"
                  min={0}
                  step="any"
                  placeholder="0"
                  value={form.minPrice}
                  error={errors.minPrice}
                  onChange={(e) => updateField('minPrice', e.target.value)}
                />
                <Input
                  id="flight-max-price"
                  label="Max Party Fare"
                  type="number"
                  min={0}
                  step="any"
                  placeholder="Any"
                  value={form.maxPrice}
                  error={errors.maxPrice}
                  onChange={(e) => updateField('maxPrice', e.target.value)}
                />
                <Select
                  id="flight-currency"
                  label="Currency"
                  value={form.currency}
                  error={errors.currency}
                  onChange={(e) => updateField('currency', e.target.value)}
                  options={[
                    { value: '', label: 'Any currency' },
                    ...currencies.map((code) => ({ value: code, label: code })),
                  ]}
                />
                <Select
                  id="flight-sort"
                  label="Sort By"
                  value={form.sort}
                  onChange={(e) =>
                    updateField('sort', e.target.value as FlightSearchForm['sort'])
                  }
                  options={[
                    { value: 'departure', label: 'Earliest Departure' },
                    { value: 'price', label: 'Lowest Fare' },
                    { value: 'duration', label: 'Shortest Duration' },
                  ]}
                />
              </div>
            </div>
          </Card>
        </fieldset>
      </form>

      {error && (
        <ErrorBanner
          title="Flight search unavailable"
          message={error}
          onRetry={() => runSearch(form)}
        />
      )}

      {!searched && !error && (
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="Ready to search flights"
          description="Choose an origin airport, destination airport, and departure date above to view available flights and cabins."
        />
      )}

      {/* Round-Trip Combination Bar */}
      {isRoundTrip && (selectedOutbound || selectedReturn) && (
        <Card className="border-primary bg-primary-soft">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wide text-primary">
                Round-Trip Selection
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text">
                <span>
                  <strong>Outbound:</strong>{' '}
                  {selectedOutbound
                    ? `${selectedOutbound.flightNumber} (${formatFlightCabin(selectedOutbound.cabin.cabinClass)}) — ${formatFlightMoney(selectedOutbound.partyFare, selectedOutbound.cabin.currency)}`
                    : 'Select an outbound flight below'}
                </span>
                <span>
                  <strong>Return:</strong>{' '}
                  {selectedReturn
                    ? `${selectedReturn.flightNumber} (${formatFlightCabin(selectedReturn.cabin.cabinClass)}) — ${formatFlightMoney(selectedReturn.partyFare, selectedReturn.cabin.currency)}`
                    : 'Select a return flight below'}
                </span>
              </div>
              {combinedCurrency && selectedOutbound && selectedReturn && (
                <p className="text-sm font-bold text-text">
                  Combined total:{' '}
                  {formatFlightMoney(
                    selectedOutbound.partyFare + selectedReturn.partyFare,
                    combinedCurrency,
                  )}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {selectedOutbound && selectedReturn ? (
                <Link
                  href={flightCheckoutHref({
                    flightId: selectedOutbound.id,
                    cabin: selectedOutbound.cabin.cabinClass,
                    returnFlightId: selectedReturn.id,
                    returnCabin: selectedReturn.cabin.cabinClass,
                    adults: query.adults,
                    children: query.children,
                    infants: query.infants,
                  })}
                >
                  <Button variant="accent">
                    Continue to Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Alert variant="info" className="py-1.5 text-xs">
                  Select both outbound and return legs to book together.
                </Alert>
              )}
            </div>
          </div>
        </Card>
      )}

      {searched && results && (
        <div className="space-y-8">
          {/* Outbound Leg Results */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-text">
                  Outbound Flights: {formatAirportSummary(originAirport, query.origin)} →{' '}
                  {formatAirportSummary(destAirport, query.destination)}
                </h2>
                <p className="text-sm text-text-muted">
                  {results.outbound.total} matching flight option
                  {results.outbound.total === 1 ? '' : 's'} on {query.departureDate}
                </p>
              </div>
            </div>

            {results.outbound.data.length === 0 ? (
              <EmptyState
                icon={<Plane className="h-6 w-6" />}
                title="No outbound flights found"
                description="Try adjusting your travel date, cabin class, stops filter, or currency/price bounds."
              />
            ) : (
              <div className="space-y-3">
                {results.outbound.data.map((item) => {
                  const isSel =
                    selectedOutbound?.id === item.id &&
                    selectedOutbound?.cabin.id === item.cabin.id;
                  return (
                    <LegResultCard
                      key={`out-${item.id}-${item.cabin.id}`}
                      item={item}
                      originCode={query.origin}
                      destinationCode={query.destination}
                      originTimezone={originAirport?.timezone}
                      destinationTimezone={destAirport?.timezone}
                      isSelected={isSel}
                      selectLabel="Select Outbound"
                      showSelectButton={isRoundTrip}
                      onSelect={() => setSelectedOutbound(isSel ? null : item)}
                      detailsHref={flightDetailsHref(item.id, item.cabin.cabinClass, query, {
                        returnFlightId: selectedReturn?.id,
                        returnCabin: selectedReturn?.cabin.cabinClass,
                      })}
                    />
                  );
                })}
              </div>
            )}
          </section>

          {/* Return Leg Results */}
          {isRoundTrip && results.return && (
            <section className="space-y-4 border-t border-border pt-6">
              <div>
                <h2 className="text-xl font-bold text-text">
                  Return Flights: {formatAirportSummary(destAirport, query.destination)} →{' '}
                  {formatAirportSummary(originAirport, query.origin)}
                </h2>
                <p className="text-sm text-text-muted">
                  {results.return.total} matching return option
                  {results.return.total === 1 ? '' : 's'} on {query.returnDate}
                </p>
              </div>

              {results.return.data.length === 0 ? (
                <EmptyState
                  icon={<Plane className="h-6 w-6" />}
                  title="No return flights found"
                  description="Try choosing a different return date or relaxing your filters."
                />
              ) : (
                <div className="space-y-3">
                  {results.return.data.map((item) => {
                    const isSel =
                      selectedReturn?.id === item.id &&
                      selectedReturn?.cabin.id === item.cabin.id;
                    return (
                      <LegResultCard
                        key={`ret-${item.id}-${item.cabin.id}`}
                        item={item}
                        originCode={query.destination}
                        destinationCode={query.origin}
                        originTimezone={destAirport?.timezone}
                        destinationTimezone={originAirport?.timezone}
                        isSelected={isSel}
                        selectLabel="Select Return"
                        showSelectButton
                        onSelect={() => setSelectedReturn(isSel ? null : item)}
                        detailsHref={flightDetailsHref(
                          selectedOutbound?.id ?? item.id,
                          selectedOutbound?.cabin.cabinClass ?? item.cabin.cabinClass,
                          query,
                          selectedOutbound
                            ? {
                                returnFlightId: item.id,
                                returnCabin: item.cabin.cabinClass,
                              }
                            : undefined,
                        )}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {maxTotalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={maxTotalPages}
              total={results.outbound.total}
              onPageChange={(nextPage) =>
                runSearch({ ...query, page: String(nextPage) })
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
