'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  Info,
  Plane,
  Power,
  RefreshCw,
  Search,
  ShieldOff,
  UserPlus,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Select,
  SkeletonCard,
  useToast,
} from '@/components/ui';
import { useAirportSearch } from '@/hooks/useReferenceData';
import { adminProvidersApi } from '@/lib/api/admin-providers';
import { getErrorMessage } from '@/lib/api/client';
import { ProviderType, Role } from '@/types/enums';
import {
  DeactivateProviderResponse,
  DiscoveredProviderItem,
  FlightSearchProviderHit,
  HotelSearchProviderHit,
  ProviderDetailSummary,
  ReactivateProviderResponse,
} from '@/types/admin-providers';

export interface ProvidersManagementWorkspaceProps {
  initialProviders?: DiscoveredProviderItem[] | null;
}

type TypeFilter = 'ALL' | ProviderType;
type StatusFilter = 'ALL' | 'ACTIVE' | 'DEACTIVATED';
type DiscoveryTab = 'directory' | 'hotels-search' | 'flights-search';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

function defaultFutureDate(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function ProvidersManagementWorkspace({
  initialProviders,
}: ProvidersManagementWorkspaceProps) {
  const { toast } = useToast();

  const [providers, setProviders] = React.useState<DiscoveredProviderItem[]>(
    initialProviders ?? [],
  );
  const [loadingDirectory, setLoadingDirectory] = React.useState(!initialProviders);
  const [directoryError, setDirectoryError] = React.useState<string | null>(null);

  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeTab, setActiveTab] = React.useState<DiscoveryTab>('directory');

  // Direct ID Lookup & Action form
  const [lookupType, setLookupType] = React.useState<ProviderType>(ProviderType.AIRLINE);
  const [lookupId, setLookupId] = React.useState('');
  const [lookingUp, setLookingUp] = React.useState(false);
  const [lookupError, setLookupError] = React.useState<string | null>(null);
  const [inspectedProvider, setInspectedProvider] = React.useState<ProviderDetailSummary | null>(
    null,
  );

  // Public Hotel Search state
  const [hotelDest, setHotelDest] = React.useState('');
  const [hotelCheckIn, setHotelCheckIn] = React.useState(() => defaultFutureDate(14));
  const [hotelCheckOut, setHotelCheckOut] = React.useState(() => defaultFutureDate(17));
  const [hotelSearchLoading, setHotelSearchLoading] = React.useState(false);
  const [hotelSearchError, setHotelSearchError] = React.useState<string | null>(null);
  const [hotelHits, setHotelHits] = React.useState<HotelSearchProviderHit[] | null>(null);

  // Public Flight Search state
  const [originQuery, setOriginQuery] = React.useState('');
  const [originCode, setOriginCode] = React.useState('');
  const [destQuery, setDestQuery] = React.useState('');
  const [destCode, setDestCode] = React.useState('');
  const [flightDate, setFlightDate] = React.useState(() => defaultFutureDate(14));
  const [flightSearchLoading, setFlightSearchLoading] = React.useState(false);
  const [flightSearchError, setFlightSearchError] = React.useState<string | null>(null);
  const [flightHits, setFlightHits] = React.useState<FlightSearchProviderHit[] | null>(null);

  const originAirports = useAirportSearch(originQuery, 5);
  const destAirports = useAirportSearch(destQuery, 5);

  // Confirm Dialog state
  const [confirmTarget, setConfirmTarget] = React.useState<{
    action: 'deactivate' | 'reactivate';
    type: ProviderType;
    id: string;
    name: string;
  } | null>(null);
  const [mutating, setMutating] = React.useState(false);
  const [lastActionResult, setLastActionResult] = React.useState<
    | { kind: 'deactivated'; payload: DeactivateProviderResponse }
    | { kind: 'reactivated'; payload: ReactivateProviderResponse }
    | null
  >(null);

  const loadDirectory = React.useCallback(async () => {
    setLoadingDirectory(true);
    setDirectoryError(null);
    try {
      const items = await adminProvidersApi.discoverProviders();
      setProviders(items);
    } catch (err) {
      setDirectoryError(getErrorMessage(err, 'Unable to load provider directory.'));
    } finally {
      setLoadingDirectory(false);
    }
  }, []);

  React.useEffect(() => {
    if (!initialProviders) {
      void loadDirectory();
    }
  }, [initialProviders, loadDirectory]);

  const mergeProviderIntoDirectory = (item: DiscoveredProviderItem) => {
    setProviders((prev) => {
      const idx = prev.findIndex((p) => p.type === item.type && p.id === item.id);
      if (idx === -1) {
        return [item, ...prev].sort((a, b) => a.name.localeCompare(b.name));
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        name: item.name || next[idx].name,
        subtitle: item.subtitle ?? next[idx].subtitle,
        isActive: item.isActive !== undefined ? item.isActive : next[idx].isActive,
      };
      return next;
    });
  };

  const handleInspectById = async (type: ProviderType, id: string) => {
    setLookupError(null);
    const trimmed = id.trim();
    if (!OBJECT_ID_REGEX.test(trimmed)) {
      setLookupError('Provider ID must be a valid 24-character MongoDB ObjectId.');
      return;
    }
    setLookingUp(true);
    try {
      const detail = await adminProvidersApi.getProviderDetails(type, trimmed);
      setInspectedProvider(detail);
      mergeProviderIntoDirectory({
        id: detail.id,
        type: detail.type,
        name: detail.name,
        subtitle: detail.iataCode ? `IATA ${detail.iataCode}` : detail.cityName,
        isActive: detail.isActive,
        moderators: [],
        source: 'Direct Lookup',
      });
    } catch (err) {
      setLookupError(
        getErrorMessage(
          err,
          type === ProviderType.HOTEL
            ? 'Hotel not found or currently deactivated (GET /api/hotels/:id hides deactivated hotels; you can still reactivate it directly by ID below).'
            : 'Airline not found.',
        ),
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleHotelSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setHotelSearchError(null);
    if (!hotelDest.trim()) {
      setHotelSearchError('Please enter a city or country destination to search active hotels.');
      return;
    }
    if (!hotelCheckIn || !hotelCheckOut || hotelCheckOut <= hotelCheckIn) {
      setHotelSearchError('Check-out date must be after check-in date.');
      return;
    }
    setHotelSearchLoading(true);
    try {
      const hits = await adminProvidersApi.searchPublicHotels({
        destination: hotelDest,
        checkInDate: hotelCheckIn,
        checkOutDate: hotelCheckOut,
        guestCount: 1,
      });
      setHotelHits(hits);
      for (const hit of hits) {
        mergeProviderIntoDirectory({
          id: hit.id,
          type: ProviderType.HOTEL,
          name: hit.name,
          subtitle: hit.cityName,
          isActive: true,
          moderators: [],
          source: 'Public Hotel Search',
        });
      }
    } catch (err) {
      setHotelSearchError(getErrorMessage(err, 'Hotel search failed.'));
    } finally {
      setHotelSearchLoading(false);
    }
  };

  const handleFlightSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlightSearchError(null);
    const originVal = (originCode || originQuery).trim().toUpperCase();
    const destVal = (destCode || destQuery).trim().toUpperCase();
    if (!originVal || !destVal || !flightDate) {
      setFlightSearchError('Provide origin airport IATA, destination airport IATA, and departure date.');
      return;
    }
    setFlightSearchLoading(true);
    try {
      const hits = await adminProvidersApi.searchPublicFlights({
        origin: originVal,
        destination: destVal,
        departureDate: flightDate,
      });
      setFlightHits(hits);
      for (const hit of hits) {
        mergeProviderIntoDirectory({
          id: hit.airlineId,
          type: ProviderType.AIRLINE,
          name: hit.airlineName,
          subtitle: hit.iataCode ? `IATA ${hit.iataCode}` : undefined,
          isActive: true,
          moderators: [],
          source: 'Public Flight Search',
        });
      }
    } catch (err) {
      setFlightSearchError(getErrorMessage(err, 'Flight search failed.'));
    } finally {
      setFlightSearchLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;
    setMutating(true);
    try {
      if (confirmTarget.action === 'deactivate') {
        const res = await adminProvidersApi.deactivateProvider(confirmTarget.type, confirmTarget.id);
        setLastActionResult({ kind: 'deactivated', payload: res });
        mergeProviderIntoDirectory({
          id: res.id,
          type: res.type,
          name: res.name,
          isActive: false,
          moderators: [],
          source: 'Admin Action',
        });
        if (inspectedProvider?.id === res.id) {
          setInspectedProvider((prev) => (prev ? { ...prev, isActive: false } : null));
        }
        if (res.type === ProviderType.HOTEL) {
          setHotelHits((prev) => (prev ? prev.filter((hit) => hit.id !== res.id) : prev));
        } else if (res.type === ProviderType.AIRLINE) {
          setFlightHits((prev) => (prev ? prev.filter((hit) => hit.airlineId !== res.id) : prev));
        }
        toast({
          variant: 'success',
          title: `${res.name} deactivated`,
          description: `Hidden from public search. Notified ${res.moderatorsNotified} moderator(s) and ${res.travelersNotified} traveler(s).`,
        });
      } else {
        const res = await adminProvidersApi.reactivateProvider(confirmTarget.type, confirmTarget.id);
        setLastActionResult({ kind: 'reactivated', payload: res });
        mergeProviderIntoDirectory({
          id: res.id,
          type: res.type,
          name: res.name,
          isActive: true,
          moderators: [],
          source: 'Admin Action',
        });
        if (inspectedProvider?.id === res.id) {
          setInspectedProvider((prev) => (prev ? { ...prev, isActive: true } : null));
        }
        toast({
          variant: 'success',
          title: `${res.name} reactivated`,
          description: `Restored to public search. Notified ${res.moderatorsNotified} moderator(s).`,
        });
      }
      setConfirmTarget(null);
    } catch (err) {
      toast({
        variant: 'danger',
        title: `Could not ${confirmTarget.action} provider`,
        description: getErrorMessage(err),
      });
    } finally {
      setMutating(false);
    }
  };

  const filteredProviders = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return providers.filter((p) => {
      if (typeFilter !== 'ALL' && p.type !== typeFilter) return false;
      if (statusFilter === 'ACTIVE' && p.isActive !== true) return false;
      if (statusFilter === 'DEACTIVATED' && p.isActive !== false) return false;
      if (q) {
        const haystack = `${p.name} ${p.id} ${p.subtitle || ''} ${p.moderators.map((m) => `${m.name} ${m.email}`).join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [providers, typeFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="text-xs font-semibold text-primary hover:underline underline-offset-2">
              Admin Console
            </Link>
            <span className="text-xs text-text-subtle">/</span>
            <span className="text-xs font-medium text-text-muted">Providers</span>
          </div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">Provider Management</h1>
          <p className="text-sm text-text-muted">
            Deactivate or reactivate Airlines and Hotels independently from moderator user accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={loadingDirectory}
            onClick={() => void loadDirectory()}
          >
            <RefreshCw className={`h-4 w-4 ${loadingDirectory ? 'animate-spin' : ''}`} />
            Refresh Providers
          </Button>
          <Link href="/admin/accounts">
            <Button type="button" variant="outline" size="md">
              Accounts & Moderators
            </Button>
          </Link>
        </div>
      </div>

      <Alert variant="info" title="Provider Deactivation vs. Moderator Account Suspension">
        <div className="flex flex-col gap-1.5 text-sm">
          <p>
            <span className="font-semibold">Deactivating a Provider (this page):</span> Sets{' '}
            <code className="font-mono text-xs">Airline.isActive = false</code> or{' '}
            <code className="font-mono text-xs">Hotel.isActive = false</code>, hides the provider from public search, and blocks new bookings — while{' '}
            <span className="font-semibold">existing CONFIRMED bookings remain valid</span> and affected travelers & moderators receive in-app notifications.
          </p>
          <p>
            <span className="font-semibold">Suspending a Moderator Account:</span> Revokes login access for a moderator user on{' '}
            <Link href="/admin/accounts" className="font-semibold underline underline-offset-2">
              Accounts Management
            </Link>{' '}
            without hiding the airline or hotel itself from travelers.
          </p>
        </div>
      </Alert>

      {lastActionResult && (
        <Alert
          variant={lastActionResult.kind === 'deactivated' ? 'warning' : 'success'}
          title={lastActionResult.payload.message}
        >
          {lastActionResult.kind === 'deactivated' ? (
            <span>
              <span className="font-semibold">{lastActionResult.payload.name}</span> ({lastActionResult.payload.type}) is now hidden from public search and new bookings. Existing confirmed bookings remain valid. Notified{' '}
              <span className="font-semibold">{lastActionResult.payload.moderatorsNotified}</span> moderator(s) and{' '}
              <span className="font-semibold">{lastActionResult.payload.travelersNotified}</span> traveler(s).
            </span>
          ) : (
            <span>
              <span className="font-semibold">{lastActionResult.payload.name}</span> ({lastActionResult.payload.type}) is now active in public search. Notified{' '}
              <span className="font-semibold">{lastActionResult.payload.moderatorsNotified}</span> moderator(s).
            </span>
          )}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Direct Provider Lookup & Status Control</CardTitle>
          <CardDescription>
            Enter any Airline or Hotel MongoDB ObjectId to inspect, deactivate, or reactivate it directly.
          </CardDescription>
        </CardHeader>

        <div className="space-y-4">
          <ErrorBanner title="Lookup Notice" message={lookupError} />

          <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-3">
              <Select
                label="Provider Type"
                value={lookupType}
                onChange={(e) => {
                  setLookupType(e.target.value as ProviderType);
                  setLookupError(null);
                }}
                options={[
                  { value: ProviderType.AIRLINE, label: 'Airline' },
                  { value: ProviderType.HOTEL, label: 'Hotel' },
                ]}
              />
            </div>

            <div className="sm:col-span-5">
              <Input
                label="Provider ObjectId"
                placeholder="24-character MongoDB ObjectId"
                value={lookupId}
                onChange={(e) => {
                  setLookupId(e.target.value);
                  setLookupError(null);
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2 sm:col-span-4">
              <Button
                type="button"
                variant="outline"
                size="md"
                isLoading={lookingUp}
                onClick={() => void handleInspectById(lookupType, lookupId)}
              >
                <Eye className="h-4 w-4" />
                Inspect
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                disabled={!OBJECT_ID_REGEX.test(lookupId.trim())}
                onClick={() =>
                  setConfirmTarget({
                    action: 'deactivate',
                    type: lookupType,
                    id: lookupId.trim(),
                    name: `${lookupType} (${lookupId.trim().slice(-6)})`,
                  })
                }
              >
                <ShieldOff className="h-4 w-4" />
                Deactivate
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={!OBJECT_ID_REGEX.test(lookupId.trim())}
                onClick={() =>
                  setConfirmTarget({
                    action: 'reactivate',
                    type: lookupType,
                    id: lookupId.trim(),
                    name: `${lookupType} (${lookupId.trim().slice(-6)})`,
                  })
                }
              >
                <Power className="h-4 w-4" />
                Reactivate
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'directory'}
          onClick={() => setActiveTab('directory')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'directory'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-surface-muted text-text-muted hover:text-text'
          }`}
        >
          <Building2 className="h-4 w-4" />
          Discovered Providers ({providers.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'hotels-search'}
          onClick={() => setActiveTab('hotels-search')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'hotels-search'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-surface-muted text-text-muted hover:text-text'
          }`}
        >
          <Search className="h-4 w-4" />
          Search Active Hotels
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'flights-search'}
          onClick={() => setActiveTab('flights-search')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'flights-search'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-surface-muted text-text-muted hover:text-text'
          }`}
        >
          <Plane className="h-4 w-4" />
          Search Active Flights
        </button>
      </div>

      {activeTab === 'directory' && (
        <div className="space-y-4">
          <Card className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-6">
              <Input
                label="Filter Providers"
                placeholder="Search by name, IATA code, city, moderator, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                label="Provider Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                options={[
                  { value: 'ALL', label: 'All Types' },
                  { value: ProviderType.AIRLINE, label: 'Airlines' },
                  { value: ProviderType.HOTEL, label: 'Hotels' },
                ]}
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'DEACTIVATED', label: 'Deactivated' },
                ]}
              />
            </div>
          </Card>

          <ErrorBanner
            title="Could Not Load Providers"
            message={directoryError}
            onRetry={() => void loadDirectory()}
          />

          {loadingDirectory ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <SkeletonCard key={idx} lines={2} />
              ))}
            </div>
          ) : filteredProviders.length === 0 ? (
            <EmptyState
              title="No matching providers in directory"
              description="Use Search Active Hotels, Search Active Flights, or Direct Provider Lookup above to discover and manage any airline or hotel."
              icon={<Info className="h-6 w-6" />}
            />
          ) : (
            <div className="space-y-3">
              {filteredProviders.map((prov) => (
                <Card
                  key={`${prov.type}:${prov.id}`}
                  className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">
                        {prov.type === ProviderType.AIRLINE ? (
                          <Plane className="h-3 w-3" />
                        ) : (
                          <Building2 className="h-3 w-3" />
                        )}
                        {prov.type === ProviderType.AIRLINE ? 'Airline' : 'Hotel'}
                      </Badge>
                      {prov.isActive === true ? (
                        <Badge variant="success">Active</Badge>
                      ) : prov.isActive === false ? (
                        <Badge variant="danger">Deactivated</Badge>
                      ) : (
                        <Badge variant="neutral">Status Unchecked</Badge>
                      )}
                      <span className="text-xs text-text-subtle">via {prov.source}</span>
                    </div>

                    <h2 className="text-base font-semibold text-text">{prov.name}</h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                      <span className="font-mono">ID: {prov.id}</span>
                      {prov.subtitle && <span>{prov.subtitle}</span>}
                    </div>

                    {prov.moderators.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-text-muted">
                        <span className="font-medium text-text">Moderators:</span>
                        {prov.moderators.map((m) => (
                          <Badge key={m.id} variant="neutral">
                            {m.name} ({m.email})
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleInspectById(prov.type, prov.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Inspect
                    </Button>

                    <Link
                      href={`/admin/moderators?role=${encodeURIComponent(
                        prov.type === ProviderType.AIRLINE
                          ? Role.AIRLINE_MODERATOR
                          : Role.HOTEL_MODERATOR,
                      )}&providerId=${encodeURIComponent(prov.id)}`}
                    >
                      <Button type="button" variant="outline" size="sm">
                        <UserPlus className="h-3.5 w-3.5" />
                        Add Mod
                      </Button>
                    </Link>

                    {prov.isActive !== false && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          setConfirmTarget({
                            action: 'deactivate',
                            type: prov.type,
                            id: prov.id,
                            name: prov.name,
                          })
                        }
                      >
                        <ShieldOff className="h-3.5 w-3.5" />
                        Deactivate
                      </Button>
                    )}

                    {prov.isActive !== true && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          setConfirmTarget({
                            action: 'reactivate',
                            type: prov.type,
                            id: prov.id,
                            name: prov.name,
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Reactivate
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'hotels-search' && (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-text">Discover Active Hotels via Search</h2>
            <p className="text-xs text-text-muted">
              Uses <code className="font-mono">GET /api/hotels/search</code>. Deactivated hotels are automatically hidden from these results.
            </p>
          </div>

          <form onSubmit={handleHotelSearch} className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <Input
                label="Destination (City or Country)"
                placeholder="e.g., Cairo, Paris, EG"
                value={hotelDest}
                onChange={(e) => setHotelDest(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                label="Check-in"
                type="date"
                value={hotelCheckIn}
                onChange={(e) => setHotelCheckIn(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                label="Check-out"
                type="date"
                value={hotelCheckOut}
                onChange={(e) => setHotelCheckOut(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" size="md" fullWidth isLoading={hotelSearchLoading}>
                <Search className="h-4 w-4" />
                Search
              </Button>
            </div>
          </form>

          <ErrorBanner title="Hotel Search Error" message={hotelSearchError} />

          {hotelHits && hotelHits.length === 0 ? (
            <EmptyState
              title="No active hotels matched"
              description="Only active hotels with available rooms for those dates appear in public search."
            />
          ) : hotelHits ? (
            <div className="divide-y divide-border">
              {hotelHits.map((hit) => (
                <div key={hit.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-text">{hit.name}</p>
                    <p className="text-xs text-text-muted">
                      {hit.cityName || 'City'} {hit.countryCode ? `(${hit.countryCode})` : ''} •{' '}
                      <span className="font-mono">{hit.id}</span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setConfirmTarget({
                        action: 'deactivate',
                        type: ProviderType.HOTEL,
                        id: hit.id,
                        name: hit.name,
                      })
                    }
                  >
                    <ShieldOff className="h-3.5 w-3.5" />
                    Deactivate Hotel
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      )}

      {activeTab === 'flights-search' && (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-text">Discover Active Airlines via Flight Search</h2>
            <p className="text-xs text-text-muted">
              Uses <code className="font-mono">GET /api/flights/search</code>. Deactivated airlines are automatically hidden from flight search.
            </p>
          </div>

          <form onSubmit={handleFlightSearch} className="grid gap-3 sm:grid-cols-12 sm:items-end">
            <div className="relative sm:col-span-4">
              <Input
                label="Origin Airport (IATA)"
                placeholder="e.g., CAI"
                value={originQuery}
                onChange={(e) => {
                  setOriginQuery(e.target.value);
                  setOriginCode('');
                }}
              />
              {originQuery.trim().length >= 2 && !originCode && originAirports.airports.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-40 w-full overflow-auto rounded-lg border border-border bg-surface shadow-md">
                  {originAirports.airports.map((ap) => (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setOriginCode(ap.iataCode);
                        setOriginQuery(`${ap.iataCode} — ${ap.cityName || ap.name}`);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-primary-soft cursor-pointer"
                    >
                      <span className="text-text">{ap.name}</span>
                      <span className="font-mono font-semibold text-primary">{ap.iataCode}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative sm:col-span-4">
              <Input
                label="Destination Airport (IATA)"
                placeholder="e.g., LHR"
                value={destQuery}
                onChange={(e) => {
                  setDestQuery(e.target.value);
                  setDestCode('');
                }}
              />
              {destQuery.trim().length >= 2 && !destCode && destAirports.airports.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-40 w-full overflow-auto rounded-lg border border-border bg-surface shadow-md">
                  {destAirports.airports.map((ap) => (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setDestCode(ap.iataCode);
                        setDestQuery(`${ap.iataCode} — ${ap.cityName || ap.name}`);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-primary-soft cursor-pointer"
                    >
                      <span className="text-text">{ap.name}</span>
                      <span className="font-mono font-semibold text-primary">{ap.iataCode}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Departure Date"
                type="date"
                value={flightDate}
                onChange={(e) => setFlightDate(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" size="md" fullWidth isLoading={flightSearchLoading}>
                <Search className="h-4 w-4" />
                Search
              </Button>
            </div>
          </form>

          <ErrorBanner title="Flight Search Error" message={flightSearchError} />

          {flightHits && flightHits.length === 0 ? (
            <EmptyState
              title="No active flights matched"
              description="Only active airlines with scheduled future flights on that route appear in search."
            />
          ) : flightHits ? (
            <div className="divide-y divide-border">
              {flightHits.map((hit) => (
                <div key={hit.airlineId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {hit.airlineName} {hit.iataCode ? `(${hit.iataCode})` : ''}
                    </p>
                    <p className="text-xs text-text-muted">
                      Sample flight {hit.sampleFlightNumber} • <span className="font-mono">{hit.airlineId}</span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setConfirmTarget({
                        action: 'deactivate',
                        type: ProviderType.AIRLINE,
                        id: hit.airlineId,
                        name: hit.airlineName,
                      })
                    }
                  >
                    <ShieldOff className="h-3.5 w-3.5" />
                    Deactivate Airline
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      )}

      <Modal
        open={Boolean(inspectedProvider)}
        onClose={() => setInspectedProvider(null)}
        title={inspectedProvider?.name || 'Provider Details'}
        description="Live provider profile and status"
        maxWidthClass="max-w-lg"
      >
        {inspectedProvider && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                {inspectedProvider.type === ProviderType.AIRLINE ? 'Airline' : 'Hotel'}
              </Badge>
              <Badge variant={inspectedProvider.isActive ? 'success' : 'danger'}>
                {inspectedProvider.isActive ? 'Active' : 'Deactivated'}
              </Badge>
            </div>

            <dl className="grid gap-2 rounded-lg border border-border bg-surface-muted/40 p-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-text-muted">Provider ID</dt>
                <dd className="font-mono text-text">{inspectedProvider.id}</dd>
              </div>
              {inspectedProvider.iataCode && (
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">IATA / ICAO</dt>
                  <dd className="font-mono text-text">
                    {inspectedProvider.iataCode}
                    {inspectedProvider.icaoCode ? ` / ${inspectedProvider.icaoCode}` : ''}
                  </dd>
                </div>
              )}
              {inspectedProvider.cityName && (
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Location</dt>
                  <dd className="text-text">
                    {inspectedProvider.cityName}
                    {inspectedProvider.countryCode ? `, ${inspectedProvider.countryCode}` : ''}
                  </dd>
                </div>
              )}
              {inspectedProvider.address && (
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Address</dt>
                  <dd className="text-right text-text">{inspectedProvider.address}</dd>
                </div>
              )}
              {typeof inspectedProvider.starRating === 'number' && (
                <div className="flex justify-between gap-2">
                  <dt className="text-text-muted">Star Rating</dt>
                  <dd className="text-text">{inspectedProvider.starRating} ★</dd>
                </div>
              )}
            </dl>

            {inspectedProvider.description && (
              <p className="text-sm text-text-muted">{inspectedProvider.description}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setInspectedProvider(null)}>
                Close
              </Button>
              {inspectedProvider.isActive ? (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => {
                    const target = inspectedProvider;
                    setInspectedProvider(null);
                    setConfirmTarget({
                      action: 'deactivate',
                      type: target.type,
                      id: target.id,
                      name: target.name,
                    });
                  }}
                >
                  Deactivate Provider
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    const target = inspectedProvider;
                    setInspectedProvider(null);
                    setConfirmTarget({
                      action: 'reactivate',
                      type: target.type,
                      id: target.id,
                      name: target.name,
                    });
                  }}
                >
                  Reactivate Provider
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => {
          if (!mutating) setConfirmTarget(null);
        }}
        onConfirm={handleConfirmAction}
        title={
          confirmTarget?.action === 'deactivate'
            ? 'Confirm Provider Deactivation'
            : 'Confirm Provider Reactivation'
        }
        description={
          confirmTarget?.action === 'deactivate'
            ? `Deactivate "${confirmTarget.name}"? It will be hidden from public search and blocked from new bookings, while existing CONFIRMED bookings remain valid and affected travelers and moderators will be notified.`
            : `Reactivate "${confirmTarget?.name ?? 'this provider'}"? It will become visible in public search and open for new bookings, and assigned moderators will be notified.`
        }
        confirmLabel={
          confirmTarget?.action === 'deactivate' ? 'Deactivate Provider' : 'Reactivate Provider'
        }
        variant={confirmTarget?.action === 'deactivate' ? 'danger' : 'primary'}
        isLoading={mutating}
      />
    </div>
  );
}
