'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CalendarClock,
  ClipboardList,
  Edit3,
  Layers,
  MapPin,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Pagination,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { getFlightStatusVariant } from '@/config/theme';
import { useAirportSearch, useCountries } from '@/hooks/useReferenceData';
import {
  airlineFlightsApi,
  formatAirportClock,
  formatManagedCabinName,
  toLocalDateTimeInputValue,
  type CreateCabinInput,
  type ManagedAirlineFlightsPage,
  type ManagedFlightCabin,
  type ManagedFlightItem,
} from '@/lib/api/airline-flights';
import { getErrorMessage } from '@/lib/api/client';
import { CabinClass, FlightStatus } from '@/types/enums';
import type { AirportItem } from '@/types/reference';

interface AirlineFlightsWorkspaceProps {
  airlineId: string;
  airlineName: string;
  airlineIata: string;
  initialPage: ManagedAirlineFlightsPage | null;
  initialError: string | null;
}

function AirportPicker({
  label,
  selectedLabel,
  onSelect,
  disabled,
}: {
  label: string;
  selectedLabel: string;
  onSelect: (airport: AirportItem) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = React.useState(selectedLabel);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setQuery(selectedLabel);
  }, [selectedLabel]);

  const { airports, isLoading } = useAirportSearch(open ? query : '', 8);

  return (
    <div className="relative">
      <Input
        label={label}
        value={query}
        disabled={disabled}
        placeholder="Search airport code or city..."
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {open && query.trim().length >= 1 && (airports.length > 0 || isLoading) && (
        <div className="absolute z-40 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-border bg-surface p-1 shadow-lg">
          {isLoading && airports.length === 0 ? (
            <p className="px-3 py-2 text-xs text-text-muted">Searching airports...</p>
          ) : (
            airports.map((ap) => (
              <button
                key={ap.id}
                type="button"
                onClick={() => {
                  setQuery(`${ap.iataCode} — ${ap.name} (${ap.timezone})`);
                  setOpen(false);
                  onSelect(ap);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-primary-soft cursor-pointer"
              >
                <span className="truncate font-medium text-text">
                  {ap.cityName ? `${ap.cityName} · ` : ''}
                  {ap.name}
                </span>
                <span className="shrink-0 font-mono font-bold text-primary">
                  {ap.iataCode}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface DraftCabinRow {
  key: string;
  cabinClass: CabinClass;
  totalSeats: string;
  basePrice: string;
  checkedBagsOverride: string;
  checkedWeightOverride: string;
}

export function AirlineFlightsWorkspace({
  airlineId,
  airlineName,
  airlineIata,
  initialPage,
  initialError,
}: AirlineFlightsWorkspaceProps) {
  const { toast } = useToast();
  const { currencies } = useCountries(250);

  const [pageData, setPageData] = React.useState<ManagedAirlineFlightsPage | null>(initialPage);
  const [loadError, setLoadError] = React.useState<string | null>(initialError);
  const [isLoading, setIsLoading] = React.useState(false);

  const [statusFilter, setStatusFilter] = React.useState<string>('');
  const [searchTerm, setSearchTerm] = React.useState('');
  const [currentPage, setCurrentPage] = React.useState(initialPage?.page ?? 1);

  // Create Flight Modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({
    flightNumber: '',
    departureAirportId: '',
    departureAirportLabel: '',
    arrivalAirportId: '',
    arrivalAirportLabel: '',
    departureTime: '',
    arrivalTime: '',
    aircraftType: '',
    stopsCount: '0',
    baseCurrency: 'USD',
  });
  const cabinCounter = React.useRef(1);
  const [draftCabins, setDraftCabins] = React.useState<DraftCabinRow[]>([
    {
      key: 'init-1',
      cabinClass: CabinClass.ECONOMY,
      totalSeats: '120',
      basePrice: '250',
      checkedBagsOverride: '',
      checkedWeightOverride: '',
    },
  ]);

  // Edit Flight Modal
  const [editingFlight, setEditingFlight] = React.useState<ManagedFlightItem | null>(null);
  const [editForm, setEditForm] = React.useState({
    flightNumber: '',
    departureAirportId: '',
    departureAirportLabel: '',
    arrivalAirportId: '',
    arrivalAirportLabel: '',
    departureTime: '',
    arrivalTime: '',
    aircraftType: '',
    stopsCount: '0',
  });

  // Cabin Inventory Modal
  const [cabinsFlight, setCabinsFlight] = React.useState<ManagedFlightItem | null>(null);
  const [cabinEdits, setCabinEdits] = React.useState<
    Record<
      string,
      {
        totalSeats: string;
        basePrice: string;
        checkedBagsOverride: string;
        checkedWeightOverride: string;
      }
    >
  >({});
  const [newCabin, setNewCabin] = React.useState({
    cabinClass: CabinClass.BUSINESS,
    totalSeats: '24',
    basePrice: '650',
    checkedBagsOverride: '',
    checkedWeightOverride: '',
  });

  // Cancel Flight Modal
  const [cancelTarget, setCancelTarget] = React.useState<ManagedFlightItem | null>(null);
  const [cancelReason, setCancelReason] = React.useState('');
  const [cancelConfirmed, setCancelConfirmed] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [modalError, setModalError] = React.useState<string | null>(null);

  const fetchFlights = React.useCallback(
    async (page = currentPage, status = statusFilter, search = searchTerm) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const res = await airlineFlightsApi.list(airlineId, {
          page,
          limit: 10,
          status: status || undefined,
          search: search.trim() || undefined,
        });
        setPageData(res);
        setCurrentPage(res.page);
      } catch (err) {
        setLoadError(getErrorMessage(err, 'Unable to load airline flights.'));
      } finally {
        setIsLoading(false);
      }
    },
    [airlineId, currentPage, statusFilter, searchTerm],
  );

  const openEditFlight = (flight: ManagedFlightItem) => {
    setModalError(null);
    setEditingFlight(flight);
    setEditForm({
      flightNumber: flight.flightNumber,
      departureAirportId: flight.departureAirport.id,
      departureAirportLabel: `${flight.departureAirport.iataCode} — ${flight.departureAirport.name} (${flight.departureAirport.timezone})`,
      arrivalAirportId: flight.arrivalAirport.id,
      arrivalAirportLabel: `${flight.arrivalAirport.iataCode} — ${flight.arrivalAirport.name} (${flight.arrivalAirport.timezone})`,
      departureTime: toLocalDateTimeInputValue(flight.departureTime),
      arrivalTime: toLocalDateTimeInputValue(flight.arrivalTime),
      aircraftType: flight.aircraftType ?? '',
      stopsCount: String(flight.stopsCount ?? 0),
    });
  };

  const openCabinsModal = (flight: ManagedFlightItem) => {
    setModalError(null);
    setCabinsFlight(flight);
    const map: Record<
      string,
      {
        totalSeats: string;
        basePrice: string;
        checkedBagsOverride: string;
        checkedWeightOverride: string;
      }
    > = {};
    for (const cabin of flight.cabins) {
      map[cabin.id] = {
        totalSeats: String(cabin.totalSeats ?? cabin.availableSeats),
        basePrice: String(cabin.basePrice),
        checkedBagsOverride:
          cabin.checkedBagsIncludedOverride !== undefined
            ? String(cabin.checkedBagsIncludedOverride)
            : '',
        checkedWeightOverride:
          cabin.checkedBagMaxWeightKgOverride !== undefined
            ? String(cabin.checkedBagMaxWeightKgOverride)
            : '',
      };
    }
    setCabinEdits(map);

    const existingClasses = new Set(flight.cabins.map((c) => c.cabinClass));
    const missingClass = Object.values(CabinClass).find((c) => !existingClasses.has(c));
    if (missingClass) {
      setNewCabin((prev) => ({ ...prev, cabinClass: missingClass }));
    }
  };

  const handleCreateFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setModalError(null);

    if (!createForm.flightNumber.trim()) {
      setModalError('Flight number is required.');
      return;
    }
    if (!createForm.departureAirportId || !createForm.arrivalAirportId) {
      setModalError('Select both departure and arrival airports from suggestions.');
      return;
    }
    if (createForm.departureAirportId === createForm.arrivalAirportId) {
      setModalError('Departure and arrival airports must differ.');
      return;
    }
    if (!createForm.departureTime || !createForm.arrivalTime) {
      setModalError('Departure and arrival local date/times are required.');
      return;
    }

    const seenCabins = new Set<CabinClass>();
    const cabinsPayload: CreateCabinInput[] = [];
    for (const row of draftCabins) {
      if (seenCabins.has(row.cabinClass)) {
        setModalError(`Duplicate cabin class ${formatManagedCabinName(row.cabinClass)}.`);
        return;
      }
      seenCabins.add(row.cabinClass);
      const totalSeats = Number(row.totalSeats);
      const basePrice = Number(row.basePrice);
      if (!Number.isInteger(totalSeats) || totalSeats < 1) {
        setModalError('Each cabin must have at least 1 total seat.');
        return;
      }
      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        setModalError('Each cabin must have a positive base price.');
        return;
      }
      cabinsPayload.push({
        cabinClass: row.cabinClass,
        totalSeats,
        basePrice,
        ...(row.checkedBagsOverride !== ''
          ? { checkedBagsIncludedOverride: Number(row.checkedBagsOverride) }
          : {}),
        ...(row.checkedWeightOverride !== ''
          ? { checkedBagMaxWeightKgOverride: Number(row.checkedWeightOverride) }
          : {}),
      });
    }

    setSubmitting(true);
    try {
      const created = await airlineFlightsApi.createFlight({
        airlineId,
        flightNumber: createForm.flightNumber.trim().toUpperCase(),
        departureAirport: createForm.departureAirportId,
        arrivalAirport: createForm.arrivalAirportId,
        departureTime: createForm.departureTime,
        arrivalTime: createForm.arrivalTime,
        aircraftType: createForm.aircraftType.trim() || undefined,
        stopsCount: Number(createForm.stopsCount || '0'),
        baseCurrency: createForm.baseCurrency,
        cabins: cabinsPayload.length > 0 ? cabinsPayload : undefined,
      });
      toast({
        variant: 'success',
        title: 'Flight created',
        description: `${created.flightNumber} has been scheduled.`,
      });
      setCreateOpen(false);
      setCreateForm({
        flightNumber: '',
        departureAirportId: '',
        departureAirportLabel: '',
        arrivalAirportId: '',
        arrivalAirportLabel: '',
        departureTime: '',
        arrivalTime: '',
        aircraftType: '',
        stopsCount: '0',
        baseCurrency: 'USD',
      });
      await fetchFlights(1);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Unable to create flight.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFlight || submitting) return;
    setModalError(null);

    if (!editForm.flightNumber.trim()) {
      setModalError('Flight number is required.');
      return;
    }
    if (editForm.departureAirportId === editForm.arrivalAirportId) {
      setModalError('Departure and arrival airports must differ.');
      return;
    }

    setSubmitting(true);
    try {
      await airlineFlightsApi.updateFlight(editingFlight.id, {
        flightNumber: editForm.flightNumber.trim().toUpperCase(),
        departureAirport: editForm.departureAirportId,
        arrivalAirport: editForm.arrivalAirportId,
        departureTime: editForm.departureTime,
        arrivalTime: editForm.arrivalTime,
        aircraftType: editForm.aircraftType.trim() || undefined,
        stopsCount: Number(editForm.stopsCount || '0'),
      });
      toast({
        variant: 'success',
        title: 'Flight updated',
        description: 'Schedule changes saved. Confirmed passengers were notified if times changed.',
      });
      setEditingFlight(null);
      await fetchFlights(currentPage);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Unable to update flight.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCabinEdit = async (cabin: ManagedFlightCabin) => {
    if (!cabinsFlight || submitting) return;
    const draft = cabinEdits[cabin.id];
    if (!draft) return;
    setModalError(null);

    const totalSeats = Number(draft.totalSeats);
    const basePrice = Number(draft.basePrice);
    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      setModalError('Total seats must be a whole number of at least 1.');
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      setModalError('Base price must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await airlineFlightsApi.updateCabin(cabinsFlight.id, cabin.id, {
        totalSeats,
        basePrice,
        ...(draft.checkedBagsOverride !== ''
          ? { checkedBagsIncludedOverride: Number(draft.checkedBagsOverride) }
          : {}),
        ...(draft.checkedWeightOverride !== ''
          ? { checkedBagMaxWeightKgOverride: Number(draft.checkedWeightOverride) }
          : {}),
      });
      toast({
        variant: 'success',
        title: `${formatManagedCabinName(cabin.cabinClass)} updated`,
        description: 'Cabin inventory and fare saved.',
      });
      await fetchFlights(currentPage);
      setCabinsFlight(null);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Unable to update cabin inventory.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddCabin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cabinsFlight || submitting) return;
    setModalError(null);

    const totalSeats = Number(newCabin.totalSeats);
    const basePrice = Number(newCabin.basePrice);
    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      setModalError('Total seats must be at least 1.');
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      setModalError('Base price must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await airlineFlightsApi.addCabin(cabinsFlight.id, {
        cabinClass: newCabin.cabinClass,
        totalSeats,
        basePrice,
        ...(newCabin.checkedBagsOverride !== ''
          ? { checkedBagsIncludedOverride: Number(newCabin.checkedBagsOverride) }
          : {}),
        ...(newCabin.checkedWeightOverride !== ''
          ? { checkedBagMaxWeightKgOverride: Number(newCabin.checkedWeightOverride) }
          : {}),
      });
      toast({
        variant: 'success',
        title: 'Cabin added',
        description: `${formatManagedCabinName(newCabin.cabinClass)} added to ${cabinsFlight.flightNumber}.`,
      });
      await fetchFlights(currentPage);
      setCabinsFlight(null);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Unable to add cabin.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancelFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget || submitting) return;
    setModalError(null);

    if (!cancelConfirmed) {
      setModalError('Confirm that you understand booked passengers will be notified and refunded.');
      return;
    }
    if (!cancelReason.trim()) {
      setModalError('Enter a cancellation reason.');
      return;
    }

    setSubmitting(true);
    try {
      await airlineFlightsApi.cancelFlight(cancelTarget.id, cancelReason.trim());
      toast({
        variant: 'success',
        title: 'Flight cancelled',
        description: `${cancelTarget.flightNumber} has been cancelled and affected passengers notified.`,
      });
      setCancelTarget(null);
      setCancelReason('');
      setCancelConfirmed(false);
      await fetchFlights(currentPage);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Unable to cancel flight.'));
    } finally {
      setSubmitting(false);
    }
  };

  const existingCabinClasses = new Set(
    (cabinsFlight?.cabins ?? []).map((c) => c.cabinClass),
  );
  const availableToAddCabins = Object.values(CabinClass).filter(
    (c) => !existingCabinClasses.has(c),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/moderator/airline"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to airline profile & policies
        </Link>
      </div>

      <header className="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-primary-soft p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Badge variant="primary">Flight Operations</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            {airlineName} ({airlineIata}) — Flights & Cabins
          </h1>
          <p className="text-sm text-text-muted">
            Create schedules in airport local timezones, manage cabin inventory & fares, cancel
            flights, and inspect passenger manifests.
          </p>
        </div>

        <Button
          type="button"
          variant="accent"
          onClick={() => {
            setModalError(null);
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Schedule New Flight
        </Button>
      </header>

      {/* Filters */}
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchFlights(1, statusFilter, searchTerm);
          }}
          className="grid items-end gap-4 sm:grid-cols-[1fr_220px_auto_auto]"
        >
          <Input
            label="Search Flight Number"
            placeholder="e.g. MS777"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value;
              setStatusFilter(next);
              void fetchFlights(1, next, searchTerm);
            }}
            options={[
              { value: '', label: 'All statuses' },
              { value: FlightStatus.SCHEDULED, label: 'Scheduled' },
              { value: FlightStatus.DELAYED, label: 'Delayed' },
              { value: FlightStatus.DEPARTED, label: 'Departed' },
              { value: FlightStatus.COMPLETED, label: 'Completed' },
              { value: FlightStatus.CANCELLED, label: 'Cancelled' },
            ]}
          />
          <Button type="submit" variant="primary" isLoading={isLoading}>
            <Search className="h-4 w-4" />
            Filter
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void fetchFlights(currentPage)}
            isLoading={isLoading}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </form>
      </Card>

      {loadError && (
        <ErrorBanner
          title="Unable to load flights"
          message={loadError}
          onRetry={() => void fetchFlights(currentPage)}
        />
      )}

      {pageData && pageData.data.length === 0 && !loadError && (
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="No flights match your filter"
          description="Schedule your first flight or clear the active status/search filter."
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setModalError(null);
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Schedule New Flight
            </Button>
          }
        />
      )}

      {pageData && pageData.data.length > 0 && (
        <div className="space-y-4">
          {pageData.data.map((flight) => {
            const isEditable = flight.status === FlightStatus.SCHEDULED;
            return (
              <Card key={flight.id} className="space-y-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-lg font-bold text-text">
                        {flight.flightNumber}
                      </span>
                      <Badge variant={getFlightStatusVariant(flight.status)}>{flight.status}</Badge>
                      {flight.aircraftType && (
                        <Badge variant="neutral">{flight.aircraftType}</Badge>
                      )}
                      <Badge variant="info">
                        {flight.stopsCount === 0 ? 'Nonstop' : `${flight.stopsCount} stop(s)`}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                      <div>
                        <span className="font-semibold text-primary">
                          {flight.departureAirport.iataCode}
                        </span>{' '}
                        <span className="text-text">{formatAirportClock(flight.departureTime)}</span>
                        <p className="flex items-center gap-1 text-xs text-text-subtle">
                          <MapPin className="h-3 w-3" />
                          {flight.departureAirport.name} ({flight.departureAirport.timezone})
                        </p>
                      </div>
                      <span className="text-text-muted">→</span>
                      <div>
                        <span className="font-semibold text-primary">
                          {flight.arrivalAirport.iataCode}
                        </span>{' '}
                        <span className="text-text">{formatAirportClock(flight.arrivalTime)}</span>
                        <p className="flex items-center gap-1 text-xs text-text-subtle">
                          <MapPin className="h-3 w-3" />
                          {flight.arrivalAirport.name} ({flight.arrivalAirport.timezone})
                        </p>
                      </div>
                    </div>

                    {flight.cancellationReason && (
                      <p className="text-xs text-danger">
                        Cancellation reason: {flight.cancellationReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!isEditable}
                      onClick={() => openEditFlight(flight)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Schedule
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!isEditable}
                      onClick={() => openCabinsModal(flight)}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Cabins ({flight.cabins.length})
                    </Button>
                    <Link href={`/moderator/airline/flights/${flight.id}/bookings`}>
                      <Button type="button" variant="primary" size="sm">
                        <ClipboardList className="h-3.5 w-3.5" />
                        Bookings & Manifest
                      </Button>
                    </Link>
                    {isEditable && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setModalError(null);
                          setCancelReason('');
                          setCancelConfirmed(false);
                          setCancelTarget(flight);
                        }}
                      >
                        <Ban className="h-3.5 w-3.5" />
                        Cancel Flight
                      </Button>
                    )}
                  </div>
                </div>

                {/* Cabins summary strip */}
                {flight.cabins.length > 0 ? (
                  <div className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
                    {flight.cabins.map((cabin) => (
                      <div
                        key={cabin.id}
                        className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-text">
                          <span>{formatManagedCabinName(cabin.cabinClass)}</span>
                          <span>
                            {cabin.currency} {cabin.basePrice.toFixed(2)}
                          </span>
                        </div>
                        <p className="mt-1 text-text-muted">
                          {cabin.availableSeats} avail / {cabin.totalSeats ?? cabin.availableSeats}{' '}
                          total
                          {typeof cabin.heldSeats === 'number' && cabin.heldSeats > 0
                            ? ` (${cabin.heldSeats} held)`
                            : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Alert variant="warning" className="text-xs">
                    No cabins configured yet. Add at least one cabin so travelers can book this
                    flight.
                  </Alert>
                )}
              </Card>
            );
          })}

          <Pagination
            page={pageData.page}
            totalPages={pageData.totalPages}
            total={pageData.total}
            onPageChange={(nextPage) => void fetchFlights(nextPage)}
          />
        </div>
      )}

      {/* Create Flight Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule New Flight"
        description="Times are interpreted in each selected airport's local IANA timezone."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateFlight} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          {modalError && <ErrorBanner message={modalError} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Flight Number"
              placeholder="e.g. MS777"
              value={createForm.flightNumber}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, flightNumber: e.target.value.toUpperCase() }))
              }
              required
            />
            <Select
              label="Base Currency"
              value={createForm.baseCurrency}
              onChange={(e) => setCreateForm((p) => ({ ...p, baseCurrency: e.target.value }))}
              options={currencies.map((code) => ({ value: code, label: code }))}
            />
            <AirportPicker
              label="Departure Airport"
              selectedLabel={createForm.departureAirportLabel}
              onSelect={(ap) =>
                setCreateForm((p) => ({
                  ...p,
                  departureAirportId: ap.id,
                  departureAirportLabel: `${ap.iataCode} — ${ap.name} (${ap.timezone})`,
                }))
              }
            />
            <AirportPicker
              label="Arrival Airport"
              selectedLabel={createForm.arrivalAirportLabel}
              onSelect={(ap) =>
                setCreateForm((p) => ({
                  ...p,
                  arrivalAirportId: ap.id,
                  arrivalAirportLabel: `${ap.iataCode} — ${ap.name} (${ap.timezone})`,
                }))
              }
            />
            <Input
              label="Departure Local Time"
              type="datetime-local"
              value={createForm.departureTime}
              onChange={(e) => setCreateForm((p) => ({ ...p, departureTime: e.target.value }))}
              required
            />
            <Input
              label="Arrival Local Time"
              type="datetime-local"
              value={createForm.arrivalTime}
              onChange={(e) => setCreateForm((p) => ({ ...p, arrivalTime: e.target.value }))}
              required
            />
            <Input
              label="Aircraft Type (optional)"
              placeholder="e.g. Boeing 787-9"
              value={createForm.aircraftType}
              onChange={(e) => setCreateForm((p) => ({ ...p, aircraftType: e.target.value }))}
            />
            <Input
              label="Stops Count"
              type="number"
              min={0}
              value={createForm.stopsCount}
              onChange={(e) => setCreateForm((p) => ({ ...p, stopsCount: e.target.value }))}
            />
          </div>

          {/* Initial Cabins */}
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text">Initial Cabin Inventory</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  cabinCounter.current += 1;
                  setDraftCabins((prev) => [
                    ...prev,
                    {
                      key: `init-${cabinCounter.current}`,
                      cabinClass: CabinClass.BUSINESS,
                      totalSeats: '20',
                      basePrice: '650',
                      checkedBagsOverride: '',
                      checkedWeightOverride: '',
                    },
                  ]);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Cabin
              </Button>
            </div>

            {draftCabins.map((row) => (
              <div
                key={row.key}
                className="grid items-end gap-2.5 rounded-xl border border-border bg-surface-muted p-3 sm:grid-cols-[1.2fr_0.8fr_0.8fr_auto]"
              >
                <Select
                  label="Cabin Class"
                  value={row.cabinClass}
                  onChange={(e) =>
                    setDraftCabins((prev) =>
                      prev.map((c) =>
                        c.key === row.key
                          ? { ...c, cabinClass: e.target.value as CabinClass }
                          : c,
                      ),
                    )
                  }
                  options={Object.values(CabinClass).map((c) => ({
                    value: c,
                    label: formatManagedCabinName(c),
                  }))}
                />
                <Input
                  label="Total Seats"
                  type="number"
                  min={1}
                  value={row.totalSeats}
                  onChange={(e) =>
                    setDraftCabins((prev) =>
                      prev.map((c) => (c.key === row.key ? { ...c, totalSeats: e.target.value } : c)),
                    )
                  }
                  required
                />
                <Input
                  label="Base Price"
                  type="number"
                  min={0.01}
                  step="any"
                  value={row.basePrice}
                  onChange={(e) =>
                    setDraftCabins((prev) =>
                      prev.map((c) => (c.key === row.key ? { ...c, basePrice: e.target.value } : c)),
                    )
                  }
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDraftCabins((prev) => prev.filter((c) => c.key !== row.key))}
                  aria-label="Remove cabin row"
                  className="text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting}>
              Create Flight
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Flight Modal */}
      <Modal
        open={Boolean(editingFlight)}
        onClose={() => setEditingFlight(null)}
        title={`Edit Flight ${editingFlight?.flightNumber ?? ''}`}
        description="Schedule changes notify passengers with confirmed bookings automatically."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleUpdateFlight} className="space-y-4">
          {modalError && <ErrorBanner message={modalError} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Flight Number"
              value={editForm.flightNumber}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, flightNumber: e.target.value.toUpperCase() }))
              }
              required
            />
            <Input
              label="Stops Count"
              type="number"
              min={0}
              value={editForm.stopsCount}
              onChange={(e) => setEditForm((p) => ({ ...p, stopsCount: e.target.value }))}
            />
            <AirportPicker
              label="Departure Airport"
              selectedLabel={editForm.departureAirportLabel}
              onSelect={(ap) =>
                setEditForm((p) => ({
                  ...p,
                  departureAirportId: ap.id,
                  departureAirportLabel: `${ap.iataCode} — ${ap.name} (${ap.timezone})`,
                }))
              }
            />
            <AirportPicker
              label="Arrival Airport"
              selectedLabel={editForm.arrivalAirportLabel}
              onSelect={(ap) =>
                setEditForm((p) => ({
                  ...p,
                  arrivalAirportId: ap.id,
                  arrivalAirportLabel: `${ap.iataCode} — ${ap.name} (${ap.timezone})`,
                }))
              }
            />
            <Input
              label="Departure Local Time"
              type="datetime-local"
              value={editForm.departureTime}
              onChange={(e) => setEditForm((p) => ({ ...p, departureTime: e.target.value }))}
              required
            />
            <Input
              label="Arrival Local Time"
              type="datetime-local"
              value={editForm.arrivalTime}
              onChange={(e) => setEditForm((p) => ({ ...p, arrivalTime: e.target.value }))}
              required
            />
            <div className="sm:col-span-2">
              <Input
                label="Aircraft Type"
                value={editForm.aircraftType}
                onChange={(e) => setEditForm((p) => ({ ...p, aircraftType: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setEditingFlight(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting}>
              <CalendarClock className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manage Cabins Modal */}
      <Modal
        open={Boolean(cabinsFlight)}
        onClose={() => setCabinsFlight(null)}
        title={`Cabin Inventory — ${cabinsFlight?.flightNumber ?? ''}`}
        description="Update seat capacity and pricing for existing cabins or add a new cabin class."
        maxWidthClass="max-w-2xl"
      >
        <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
          {modalError && <ErrorBanner message={modalError} />}

          {(cabinsFlight?.cabins ?? []).map((cabin) => {
            const draft = cabinEdits[cabin.id];
            if (!draft) return null;
            return (
              <div
                key={cabin.id}
                className="space-y-3 rounded-xl border border-border bg-surface-muted p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text">
                    {formatManagedCabinName(cabin.cabinClass)}
                  </span>
                  <span className="text-xs text-text-muted">
                    {cabin.availableSeats} available · {cabin.heldSeats ?? 0} held
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-4">
                  <Input
                    label="Total Seats"
                    type="number"
                    min={1}
                    value={draft.totalSeats}
                    onChange={(e) =>
                      setCabinEdits((prev) => ({
                        ...prev,
                        [cabin.id]: { ...draft, totalSeats: e.target.value },
                      }))
                    }
                  />
                  <Input
                    label={`Base Price (${cabin.currency})`}
                    type="number"
                    min={0.01}
                    step="any"
                    value={draft.basePrice}
                    onChange={(e) =>
                      setCabinEdits((prev) => ({
                        ...prev,
                        [cabin.id]: { ...draft, basePrice: e.target.value },
                      }))
                    }
                  />
                  <Input
                    label="Bags Override"
                    type="number"
                    min={0}
                    placeholder="Default"
                    value={draft.checkedBagsOverride}
                    onChange={(e) =>
                      setCabinEdits((prev) => ({
                        ...prev,
                        [cabin.id]: { ...draft, checkedBagsOverride: e.target.value },
                      }))
                    }
                  />
                  <Input
                    label="Max kg Override"
                    type="number"
                    min={1}
                    placeholder="Default"
                    value={draft.checkedWeightOverride}
                    onChange={(e) =>
                      setCabinEdits((prev) => ({
                        ...prev,
                        [cabin.id]: { ...draft, checkedWeightOverride: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    isLoading={submitting}
                    onClick={() => void handleSaveCabinEdit(cabin)}
                  >
                    Save Cabin
                  </Button>
                </div>
              </div>
            );
          })}

          {availableToAddCabins.length > 0 && (
            <form
              onSubmit={handleAddCabin}
              className="space-y-3 rounded-xl border border-dashed border-border-strong p-4"
            >
              <p className="text-sm font-semibold text-text">Add Missing Cabin Class</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Select
                  label="Cabin Class"
                  value={newCabin.cabinClass}
                  onChange={(e) =>
                    setNewCabin((p) => ({ ...p, cabinClass: e.target.value as CabinClass }))
                  }
                  options={availableToAddCabins.map((c) => ({
                    value: c,
                    label: formatManagedCabinName(c),
                  }))}
                />
                <Input
                  label="Total Seats"
                  type="number"
                  min={1}
                  value={newCabin.totalSeats}
                  onChange={(e) => setNewCabin((p) => ({ ...p, totalSeats: e.target.value }))}
                  required
                />
                <Input
                  label="Base Price"
                  type="number"
                  min={0.01}
                  step="any"
                  value={newCabin.basePrice}
                  onChange={(e) => setNewCabin((p) => ({ ...p, basePrice: e.target.value }))}
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" variant="accent" isLoading={submitting}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Cabin
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Cancel Flight Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Flight ${cancelTarget?.flightNumber ?? ''}?`}
        description="This action cannot be undone."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleConfirmCancelFlight} className="space-y-4">
          {modalError && <ErrorBanner message={modalError} />}

          <Alert variant="warning" title="Passenger notifications & refunds">
            <span className="inline-flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              Cancelling this flight notifies all booked passengers, expires pending holds, and
              automatically queues full refunds for all confirmed bookings.
            </span>
          </Alert>

          <Textarea
            label="Cancellation Reason"
            placeholder="Explain why this flight is being cancelled (e.g. Operational maintenance)..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            required
          />

          <label className="flex items-start gap-2.5 text-sm text-text cursor-pointer">
            <input
              type="checkbox"
              checked={cancelConfirmed}
              onChange={(e) => setCancelConfirmed(e.target.checked)}
              className="mt-1 accent-danger"
            />
            <span>
              I confirm that I want to permanently cancel flight{' '}
              <strong>{cancelTarget?.flightNumber}</strong> and notify all affected passengers.
            </span>
          </label>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Flight
            </Button>
            <Button type="submit" variant="danger" isLoading={submitting}>
              <Ban className="h-4 w-4" />
              Confirm Flight Cancellation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
