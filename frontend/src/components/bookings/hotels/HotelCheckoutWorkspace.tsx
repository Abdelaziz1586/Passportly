'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { HoldCountdown } from '@/components/bookings/flights/HoldCountdown';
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
  Textarea,
  useToast,
} from '@/components/ui';
import {
  createHotelBooking,
  formatMoney,
  getHotelDetailsForCheckout,
  type HotelBookingResponse,
  type HotelRoomSelectionInput,
  type PublicHotelDetails,
  type PublicHotelRoomSummary,
} from '@/lib/api/bookings';
import { getErrorMessage } from '@/lib/api/client';

const PRIMARY_GUEST_NAME_REGEX = /^\p{L}[\p{L}\p{M} '.-]*$/u;

interface RoomDraft {
  key: string;
  roomId: string;
  adults: number;
  childrenAgesText: string;
}

function getRoomId(room: PublicHotelRoomSummary): string {
  return room.id || room._id || '';
}

function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00.000Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00.000Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

function parseChildrenAges(text: string): { ages: number[]; error?: string } {
  const trimmed = text.trim();
  if (!trimmed) return { ages: [] };
  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const ages: number[] = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part)) {
      return { ages: [], error: 'Enter comma-separated whole ages between 0 and 17 (e.g., 4, 9).' };
    }
    const age = Number.parseInt(part, 10);
    if (age < 0 || age > 17) {
      return { ages: [], error: 'Child ages must be between 0 and 17.' };
    }
    ages.push(age);
  }
  return { ages };
}

function parseInitialRooms(rawParams: string[]): RoomDraft[] {
  const combined = rawParams.join(',').trim();
  if (!combined) return [];

  if (combined.startsWith('[')) {
    try {
      const parsed = JSON.parse(combined) as Array<{
        roomId?: string;
        adults?: number;
        childrenAges?: number[];
      }>;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((item) => typeof item.roomId === 'string' && item.roomId.trim())
          .map((item, idx) => {
            const parsedAdults = item.adults === undefined ? 2 : Number(item.adults);
            return {
              key: `room-${idx}-${item.roomId}`,
              roomId: item.roomId!.trim(),
              adults: Number.isFinite(parsedAdults) ? Math.max(0, Math.floor(parsedAdults)) : 2,
              childrenAgesText: Array.isArray(item.childrenAges)
                ? item.childrenAges.join(', ')
                : '',
            };
          });
      }
    } catch {
      // Fallback to comma-separated IDs below
    }
  }

  return combined
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .map((roomId, idx) => ({
      key: `room-${idx}-${roomId}`,
      roomId,
      adults: 2,
      childrenAgesText: '',
    }));
}

function formatUtcDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}

export function HotelCheckoutWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const hotelId = searchParams.get('hotelId')?.trim() || '';
  const initialCheckIn = searchParams.get('checkIn')?.trim() || '';
  const initialCheckOut = searchParams.get('checkOut')?.trim() || '';
  const initialRoomParams = searchParams.getAll('rooms');

  const [hotel, setHotel] = React.useState<PublicHotelDetails | null>(null);
  const [isLoadingHotel, setIsLoadingHotel] = React.useState(Boolean(hotelId));
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [checkInDate, setCheckInDate] = React.useState(initialCheckIn);
  const [checkOutDate, setCheckOutDate] = React.useState(initialCheckOut);
  const [roomDrafts, setRoomDrafts] = React.useState<RoomDraft[]>(() =>
    parseInitialRooms(initialRoomParams),
  );

  const [primaryGuestName, setPrimaryGuestName] = React.useState('');
  const [primaryGuestEmail, setPrimaryGuestEmail] = React.useState('');
  const [primaryGuestPhone, setPrimaryGuestPhone] = React.useState('');
  const [specialRequests, setSpecialRequests] = React.useState('');

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [guestNameError, setGuestNameError] = React.useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = React.useState<HotelBookingResponse | null>(null);
  const [isHoldExpired, setIsHoldExpired] = React.useState(false);
  const errorBannerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (submitError) {
      errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [submitError]);

  React.useEffect(() => {
    if (!user) return;
    setPrimaryGuestName((prev) => prev || `${user.firstName} ${user.lastName}`.trim());
    setPrimaryGuestEmail((prev) => prev || user.email);
  }, [user]);

  const loadHotel = React.useCallback(async () => {
    if (!hotelId) {
      setIsLoadingHotel(false);
      return;
    }
    setIsLoadingHotel(true);
    setLoadError(null);
    try {
      const data = await getHotelDetailsForCheckout(
        hotelId,
        initialCheckIn || undefined,
        initialCheckOut || undefined,
      );
      setHotel(data);

      const availableRoomList = data.rooms?.data ?? [];
      setRoomDrafts((prev) => {
        if (prev.length > 0) return prev;
        if (availableRoomList.length === 0) return [];
        const firstId = getRoomId(availableRoomList[0]);
        return firstId
          ? [{ key: `room-0-${firstId}`, roomId: firstId, adults: 2, childrenAgesText: '' }]
          : [];
      });
    } catch (err) {
      setLoadError(getErrorMessage(err, 'Unable to load hotel details for checkout.'));
    } finally {
      setIsLoadingHotel(false);
    }
  }, [hotelId, initialCheckIn, initialCheckOut]);

  React.useEffect(() => {
    void loadHotel();
  }, [loadHotel]);

  const catalogRooms = React.useMemo(() => hotel?.rooms?.data ?? [], [hotel]);
  const roomById = React.useMemo(() => {
    const map = new Map<string, PublicHotelRoomSummary>();
    for (const r of catalogRooms) {
      const id = getRoomId(r);
      if (id) map.set(id, r);
    }
    return map;
  }, [catalogRooms]);

  const nights = calculateNights(checkInDate, checkOutDate);
  const currency =
    createdBooking?.currency ||
    catalogRooms[0]?.currency ||
    hotel?.currency ||
    'USD';

  const estimatedTotal = React.useMemo(() => {
    if (nights <= 0) return 0;
    return roomDrafts.reduce((sum, draft) => {
      const room = roomById.get(draft.roomId);
      if (!room) return sum;
      return sum + room.basePricePerNight * nights;
    }, 0);
  }, [nights, roomDrafts, roomById]);

  const totalGuests = React.useMemo(() => {
    return roomDrafts.reduce((sum, draft) => {
      const { ages } = parseChildrenAges(draft.childrenAgesText);
      return sum + draft.adults + ages.length;
    }, 0);
  }, [roomDrafts]);

  const handleAddRoom = () => {
    const defaultRoom = catalogRooms[0];
    if (!defaultRoom) return;
    const nextId = getRoomId(defaultRoom);
    setRoomDrafts((prev) => [
      ...prev,
      {
        key: `room-${Date.now()}-${prev.length}`,
        roomId: nextId,
        adults: 1,
        childrenAgesText: '',
      },
    ]);
  };

  const handleRemoveRoom = (key: string) => {
    setRoomDrafts((prev) => prev.filter((item) => item.key !== key));
  };

  const handleUpdateRoom = (key: string, patch: Partial<RoomDraft>) => {
    setRoomDrafts((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  };

  const handleCreateHold = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!checkInDate || !checkOutDate || nights <= 0) {
      setSubmitError('Check-out date must be after check-in date.');
      return;
    }
    if (roomDrafts.length === 0) {
      setSubmitError('Select at least one room to continue.');
      return;
    }
    if (!primaryGuestName.trim() || !primaryGuestEmail.trim()) {
      setSubmitError('Primary guest name and email are required.');
      return;
    }
    if (!PRIMARY_GUEST_NAME_REGEX.test(primaryGuestName.trim())) {
      const msg =
        'Full name must start with a letter and may only contain letters, spaces, apostrophes, dots, and hyphens (no numbers).';
      setGuestNameError(msg);
      setSubmitError(msg);
      return;
    }
    setGuestNameError(null);

    let totalAdults = 0;
    const roomsPayload: HotelRoomSelectionInput[] = [];
    for (let i = 0; i < roomDrafts.length; i += 1) {
      const draft = roomDrafts[i];
      if (!draft.roomId) {
        setSubmitError(`Room #${i + 1} must have a room type selected.`);
        return;
      }
      const { ages, error } = parseChildrenAges(draft.childrenAgesText);
      if (error) {
        setSubmitError(`Room #${i + 1}: ${error}`);
        return;
      }
      const roomGuests = draft.adults + ages.length;
      if (roomGuests < 1) {
        setSubmitError(`Room #${i + 1} must have at least one guest.`);
        return;
      }
      const roomMeta = roomById.get(draft.roomId);
      if (roomMeta && roomGuests > roomMeta.maxOccupancy) {
        setSubmitError(
          `Room #${i + 1} (${roomMeta.name}) allows at most ${roomMeta.maxOccupancy} guest(s).`,
        );
        return;
      }
      totalAdults += draft.adults;
      roomsPayload.push({
        roomId: draft.roomId,
        adults: draft.adults,
        ...(ages.length > 0 ? { childrenAges: ages } : {}),
      });
    }

    if (totalAdults < 1) {
      setSubmitError('At least one adult guest is required across the reservation.');
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await createHotelBooking({
        hotelId,
        checkInDate,
        checkOutDate,
        rooms: roomsPayload,
        primaryGuestName: primaryGuestName.trim(),
        primaryGuestEmail: primaryGuestEmail.trim(),
        ...(primaryGuestPhone.trim() ? { primaryGuestPhone: primaryGuestPhone.trim() } : {}),
        ...(specialRequests.trim() ? { specialRequests: specialRequests.trim() } : {}),
      });
      setCreatedBooking(booking);
      setIsHoldExpired(false);
      toast({
        title: `Rooms held (${booking.bookingReference})`,
        description: 'Complete policy acceptance and payment before the 10-minute hold expires.',
        variant: 'success',
      });
    } catch (err) {
      setSubmitError(
        getErrorMessage(
          err,
          'Could not reserve the selected rooms. One or more rooms may be unavailable for the full stay.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!hotelId) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No hotel selected for checkout"
          description="Pick a hotel, stay dates, and room(s) from the hotels catalog first, then continue to multi-room checkout."
          action={
            <Link href="/hotels">
              <Button variant="primary">Browse Hotels</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (isLoadingHotel) {
    return <PageLoading message="Loading hotel rooms and stay summary..." />;
  }

  if (loadError || !hotel) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-8">
        <ErrorBanner
          title="Unable to start hotel checkout"
          message={loadError || 'Hotel not found.'}
          onRetry={() => void loadHotel()}
        />
        <Link href="/hotels">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Hotels
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/hotels/${encodeURIComponent(hotelId)}`}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Hotel Details
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            Hotel Multi-Room Checkout
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            {createdBooking
              ? 'Your rooms are atomically held for 10 minutes. Review the summary and proceed to payment.'
              : 'Configure rooms, guest counts, and primary contact details to place an atomic reservation hold.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <Badge variant={createdBooking ? 'success' : 'primary'}>1. Rooms & Guest Info</Badge>
          <span className="text-text-subtle">→</span>
          <Badge variant={createdBooking ? 'primary' : 'neutral'}>2. Hold Summary</Badge>
          <span className="text-text-subtle">→</span>
          <Badge variant="neutral">3. Policies & Pay</Badge>
        </div>
      </div>

      {createdBooking?.holdExpiresAt && (
        <HoldCountdown
          expiresAt={createdBooking.holdExpiresAt}
          onExpire={() => setIsHoldExpired(true)}
          label={`Reservation ${createdBooking.bookingReference} — room hold expires in`}
        />
      )}

      {isHoldExpired && createdBooking && (
        <Alert variant="danger" title="Your 10-minute room hold has expired">
          <p>
            The reserved rooms were released back to inventory. Restart checkout to place a fresh
            hold.
          </p>
          <div className="mt-3">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCreatedBooking(null);
                setIsHoldExpired(false);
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
          {!createdBooking ? (
            <form onSubmit={handleCreateHold} className="space-y-6">
              <div ref={errorBannerRef}>
                <ErrorBanner message={submitError} title="Reservation hold could not be placed" />
              </div>

              <Card className="space-y-4">
                <CardHeader className="mb-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Calendar className="h-4 w-4 text-primary" />
                    Stay Dates
                  </CardTitle>
                  <CardDescription>
                    Every night of every selected room is verified and held atomically in one
                    transaction.
                  </CardDescription>
                </CardHeader>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Check-in Date"
                    type="date"
                    required
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                  />
                  <Input
                    label="Check-out Date"
                    type="date"
                    required
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                  />
                </div>
              </Card>

              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BedDouble className="h-4 w-4 text-primary" />
                      Selected Rooms ({roomDrafts.length})
                    </CardTitle>
                    <CardDescription>
                      Add multiple rooms in a single reservation. If any room or night is
                      unavailable, the entire hold rolls back safely.
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddRoom}
                    disabled={catalogRooms.length === 0}
                  >
                    <Plus className="h-4 w-4" />
                    Add Room
                  </Button>
                </div>

                {catalogRooms.length === 0 ? (
                  <Alert variant="warning" title="No active rooms found">
                    This hotel currently has no active rooms available for booking.
                  </Alert>
                ) : roomDrafts.length === 0 ? (
                  <Alert variant="info" title="No rooms added yet">
                    Click &ldquo;Add Room&rdquo; above to select one or more rooms for your stay.
                  </Alert>
                ) : (
                  <div className="space-y-4">
                    {roomDrafts.map((draft, idx) => {
                      const roomMeta = roomById.get(draft.roomId);
                      return (
                        <div
                          key={draft.key}
                          className="rounded-xl border border-border bg-bg p-4 space-y-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-text">
                              Room {idx + 1}
                              {roomMeta ? ` — ${roomMeta.name}` : ''}
                            </span>
                            {roomDrafts.length > 1 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveRoom(draft.key)}
                                aria-label={`Remove room ${idx + 1}`}
                              >
                                <Trash2 className="h-4 w-4 text-danger" />
                                Remove
                              </Button>
                            )}
                          </div>

                          <div className="grid gap-4 sm:grid-cols-3">
                            <Select
                              label="Room Type"
                              required
                              value={draft.roomId}
                              onChange={(e) =>
                                handleUpdateRoom(draft.key, { roomId: e.target.value })
                              }
                              options={catalogRooms.map((r) => {
                                const id = getRoomId(r);
                                return {
                                  value: id,
                                  label: `${r.name} — ${formatMoney(r.basePricePerNight, r.currency)}/night (max ${r.maxOccupancy})`,
                                };
                              })}
                            />
                            <Input
                              label="Adults"
                              type="number"
                              min={0}
                              max={roomMeta?.maxOccupancy ?? 10}
                              required
                              value={draft.adults}
                              onChange={(e) =>
                                handleUpdateRoom(draft.key, {
                                  adults: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                                })
                              }
                            />
                            <Input
                              label="Children Ages (0–17)"
                              placeholder="e.g., 5, 10"
                              value={draft.childrenAgesText}
                              hint="Optional, comma-separated"
                              onChange={(e) =>
                                handleUpdateRoom(draft.key, {
                                  childrenAgesText: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="space-y-4">
                <CardHeader className="mb-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="h-4 w-4 text-primary" />
                    Primary Guest Contact
                  </CardTitle>
                  <CardDescription>
                    Used for reservation confirmation and hotel check-in details.
                  </CardDescription>
                </CardHeader>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name"
                    required
                    placeholder="Layla Hassan"
                    value={primaryGuestName}
                    error={guestNameError ?? undefined}
                    hint="Letters, spaces, apostrophes, dots, and hyphens only"
                    onChange={(e) => {
                      setPrimaryGuestName(e.target.value);
                      if (guestNameError) setGuestNameError(null);
                    }}
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    required
                    placeholder="layla@example.com"
                    value={primaryGuestEmail}
                    onChange={(e) => setPrimaryGuestEmail(e.target.value)}
                  />
                  <Input
                    label="Phone Number"
                    placeholder="+20 100 000 0000"
                    value={primaryGuestPhone}
                    hint="Optional"
                    onChange={(e) => setPrimaryGuestPhone(e.target.value)}
                  />
                </div>

                <Textarea
                  label="Special Requests"
                  rows={3}
                  maxLength={500}
                  placeholder="Late check-in, high floor, airport shuttle inquiry..."
                  value={specialRequests}
                  hint="Optional (up to 500 characters)"
                  onChange={(e) => setSpecialRequests(e.target.value)}
                />

                {submitError && (
                  <ErrorBanner message={submitError} title="Please review your details" />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-xs text-text-muted">
                    Holding <strong className="text-text">{roomDrafts.length}</strong> room
                    {roomDrafts.length !== 1 ? 's' : ''} for{' '}
                    <strong className="text-text">{nights}</strong> night
                    {nights !== 1 ? 's' : ''}.
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={isSubmitting}
                    disabled={catalogRooms.length === 0 || roomDrafts.length === 0}
                  >
                    Place 10-Minute Room Hold
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            </form>
          ) : (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <h2 className="text-lg font-semibold text-text">
                      Rooms Held — Reference {createdBooking.bookingReference}
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-text-muted">
                    {createdBooking.hotelName} • {formatUtcDate(createdBooking.checkInDate)} →{' '}
                    {formatUtcDate(createdBooking.checkOutDate)} ({createdBooking.nights} night
                    {createdBooking.nights !== 1 ? 's' : ''})
                  </p>
                </div>
                <Badge variant="warning">Pending Payment</Badge>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-text">Reserved Rooms Breakdown</h3>
                {createdBooking.rooms.map((room, idx) => (
                  <div
                    key={`${room.roomId}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-text">{room.roomName}</p>
                      <p className="text-xs text-text-muted">
                        {room.adults} adult{room.adults !== 1 ? 's' : ''}
                        {room.childrenAges.length > 0
                          ? `, ${room.childrenAges.length} child${room.childrenAges.length !== 1 ? 'ren' : ''} (ages ${room.childrenAges.join(', ')})`
                          : ''}{' '}
                        • {formatMoney(room.averagePricePerNight, createdBooking.currency)}/night
                        avg × {room.nights} night{room.nights !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <span className="font-semibold text-text">
                      {formatMoney(room.subtotal, createdBooking.currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>
                    Next step: review hotel cancellation & check-in policies and pay via Stripe.
                  </span>
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={isHoldExpired}
                  onClick={() =>
                    router.push(`/bookings/hotel/${encodeURIComponent(createdBooking.id)}/pay`)
                  }
                >
                  Continue to Policies & Payment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="space-y-4">
            <CardHeader className="mb-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-primary" />
                {hotel.name}
              </CardTitle>
              <CardDescription>
                {[hotel.cityName, hotel.countryCode].filter(Boolean).join(', ') ||
                  hotel.address ||
                  'Hotel Stay Summary'}
              </CardDescription>
            </CardHeader>

            <div className="space-y-2 border-t border-border pt-3 text-sm">
              <div className="flex items-center justify-between text-text-muted">
                <span>Stay Length</span>
                <span className="font-medium text-text">
                  {createdBooking ? createdBooking.nights : nights} night
                  {(createdBooking ? createdBooking.nights : nights) !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between text-text-muted">
                <span>Rooms</span>
                <span className="font-medium text-text">
                  {createdBooking ? createdBooking.rooms.length : roomDrafts.length}
                </span>
              </div>
              <div className="flex items-center justify-between text-text-muted">
                <span>Total Guests</span>
                <span className="font-medium text-text">
                  {createdBooking ? createdBooking.guestCount : totalGuests}
                </span>
              </div>
              {hotel.checkInTime && hotel.checkOutTime && (
                <div className="flex items-center justify-between text-text-muted">
                  <span>Check-in / Out</span>
                  <span className="font-medium text-text">
                    {hotel.checkInTime} / {hotel.checkOutTime}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-bold text-text">
                <span>{createdBooking ? 'Confirmed Hold Total' : 'Estimated Total'}</span>
                <span className="text-primary">
                  {formatMoney(createdBooking ? createdBooking.totalPrice : estimatedTotal, currency)}
                </span>
              </div>
            </div>

            {!createdBooking && (
              <p className="text-xs text-text-subtle">
                Final total is computed on the server using any per-night rate overrides configured
                by the hotel.
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
