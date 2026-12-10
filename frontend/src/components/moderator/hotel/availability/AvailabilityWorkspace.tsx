"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { CalendarDays } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { getErrorMessage } from "@/lib/api/client";
import {
  hotelRoomManagementApi as api,
  managementRangeError,
  type AvailabilityFields,
  type ManagedCalendar,
} from "@/lib/api/hotel-room-management";
interface Props {
  hotelId: string;
  start: string;
  end: string;
  initialRoomId: string;
  calendar: ManagedCalendar | null;
  error: string | null;
}
const nextDate = (value: string) =>
  new Date(Date.parse(`${value}T00:00:00Z`) + 86400000)
    .toISOString()
    .slice(0, 10);
const dateText = (value: string) =>
  new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const formatMoney = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};
export function AvailabilityWorkspace({
  hotelId,
  start,
  end,
  initialRoomId,
  calendar,
  error,
}: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const activeRooms = calendar?.rooms.filter((room) => room.isActive) ?? [];
  const [view, setView] = useState({ start, end });
  const [range, setRange] = useState({ start, end });
  const [roomId, setRoomId] = useState(
    activeRooms.find((room) => room.roomId === initialRoomId)?.roomId ??
      activeRooms[0]?.roomId ??
      "",
  );
  const [mode, setMode] = useState("update");
  const [units, setUnits] = useState("");
  const [priceMode, setPriceMode] = useState("unchanged");
  const [price, setPrice] = useState("");
  const [blocked, setBlocked] = useState("unchanged");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [staged, setStaged] = useState<AvailabilityFields | null>(null);
  const selectedRoom = calendar?.rooms.find((room) => room.roomId === roomId);
  const selectedNights =
    selectedRoom?.dates.filter(
      (date) =>
        date.date.slice(0, 10) >= range.start &&
        date.date.slice(0, 10) < range.end,
    ) ?? [];
  const reservedFloor = Math.max(
    0,
    ...selectedNights.map((night) => night.bookedUnits + night.heldUnits),
  );
  function show(event: FormEvent) {
    event.preventDefault();
    const message = managementRangeError(view.start, view.end);
    setFormError(message);
    if (!message)
      startTransition(() =>
        router.push(
          `/moderator/hotel/availability?${new URLSearchParams({ startDate: view.start, endDate: view.end, ...(roomId ? { roomId } : {}) })}`,
        ),
      );
  }
  async function apply(body: AvailabilityFields) {
    if (busy) return;
    setBusy(true);
    setFormError(null);
    try {
      await api.availability(hotelId, roomId, body, mode === "initialize");
      setStaged(null);
      setUnits("");
      setPriceMode("unchanged");
      setPrice("");
      setBlocked("unchanged");
      setReason("");
      setMode("update");
      toast({ title: "Availability saved", variant: "success" });
      startTransition(() => router.refresh());
    } catch (err) {
      setStaged(null);
      setFormError(getErrorMessage(err, "Unable to update availability."));
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const rangeError = managementRangeError(range.start, range.end);
    if (rangeError) {
      setFormError(rangeError);
      return;
    }
    if (!activeRooms.some((room) => room.roomId === roomId)) {
      setFormError("Choose an active room from your assigned hotel.");
      return;
    }
    if (
      units !== "" &&
      (!/^\d+$/.test(units) ||
        Number(units) > 10000 ||
        Number(units) < reservedFloor)
    ) {
      setFormError(
        `Nightly units must be a whole number from ${reservedFloor} to 10000 and cannot be below booked plus held units.`,
      );
      return;
    }
    if (
      priceMode === "override" &&
      (!/^\d+(?:\.\d{1,2})?$/.test(price) ||
        Number(price) <= 0 ||
        Number(price) > 1000000)
    ) {
      setFormError(
        "Enter a positive nightly price up to 1000000 with at most 2 decimals.",
      );
      return;
    }
    if ((blocked === "block" || units === "0") && reservedFloor > 0) {
      setFormError(
        "Dates with booked or held units cannot be blocked or closed.",
      );
      return;
    }
    const body: AvailabilityFields = {
      startDate: range.start,
      endDate: range.end,
      ...(units !== "" ? { totalUnits: Number(units) } : {}),
      ...(priceMode === "override"
        ? { priceOverride: Number(price) }
        : priceMode === "base"
          ? { priceOverride: null }
          : {}),
      ...(blocked !== "unchanged" ? { isBlocked: blocked === "block" } : {}),
      ...(blocked === "block" ? { blockReason: reason.trim() } : {}),
    };
    if (mode === "update" && Object.keys(body).length === 2) {
      setFormError(
        "Choose a price, inventory, or blocking change before saving.",
      );
      return;
    }
    setFormError(null);
    if (body.isBlocked || body.totalUnits === 0) setStaged(body);
    else void apply(body);
  }
  function editNight(id: string, date: string) {
    const day = date.slice(0, 10);
    setRoomId(id);
    setRange({ start: day, end: nextDate(day) });
    setMode("update");
    setFormError(null);
    setUnits("");
    setPriceMode("unchanged");
    setBlocked("unchanged");
    setReason("");
    document
      .getElementById("availability-editor")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <div className="min-w-0 space-y-6" aria-busy={pending}>
      <header>
        <Link
          href="/moderator/hotel"
          className="text-sm font-medium text-primary hover:underline"
        >
          ← Hotel workspace
        </Link>
        <h1 className="mt-3 flex items-center gap-3 text-3xl font-bold tracking-tight text-text">
          <CalendarDays className="h-7 w-7 text-primary" /> Every night,
          accounted for.
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          Manage nightly prices, inventory and blocked dates. All dates use UTC
          midnight; end dates are excluded.
        </p>
      </header>
      <Card>
        <form onSubmit={show}>
          <fieldset
            disabled={!ready}
            className="min-w-0 w-full grid items-end gap-4 sm:grid-cols-3"
          >
            <Input
              label="Calendar start"
              required
              type="date"
              value={view.start}
              onChange={(event) =>
                setView((current) => ({
                  ...current,
                  start: event.target.value,
                }))
              }
            />
            <Input
              label="Calendar end (exclusive)"
              required
              type="date"
              value={view.end}
              onChange={(event) =>
                setView((current) => ({ ...current, end: event.target.value }))
              }
            />
            <Button type="submit" isLoading={pending} disabled={busy}>
              Show calendar
            </Button>
          </fieldset>
        </form>
      </Card>
      <ErrorBanner
        message={error}
        onRetry={() => startTransition(() => router.refresh())}
      />
      <ErrorBanner message={formError} />
      {pending && (
        <p role="status" className="text-sm text-primary">
          Refreshing availability…
        </p>
      )}
      {calendar && !calendar.rooms.length && (
        <EmptyState
          title="Create a room to start your calendar"
          description="Nightly availability is initialized separately from room creation."
          action={
            <Link
              href="/moderator/hotel/rooms"
              className="font-semibold text-primary hover:underline"
            >
              Manage rooms
            </Link>
          }
        />
      )}
      {calendar && calendar.rooms.length > 0 && (
        <Card className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-text">Nightly inventory</h2>
            <div className="flex flex-wrap gap-2">
              <Badge variant="success">Available</Badge>
              <Badge variant="warning">Booked / held</Badge>
              <Badge variant="danger">Blocked</Badge>
              <Badge>Unavailable</Badge>
            </div>
          </div>
          <p className="mb-4 text-xs text-text-muted">
            Scroll horizontally for every night. Select a day to edit it;
            inactive rooms must be reactivated in Rooms.
          </p>
          <div className="max-w-full overflow-auto">
            <table className="w-full border-collapse whitespace-nowrap text-left text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-surface p-3 text-text">
                    Room
                  </th>
                  {calendar.rooms[0].dates.map((night) => (
                    <th
                      key={night.date}
                      className="p-3 font-medium text-text-muted"
                    >
                      {dateText(night.date)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {calendar.rooms.map((room) => (
                  <tr key={room.roomId} className="border-t border-border">
                    <th className="sticky left-0 z-10 bg-surface p-3 font-semibold text-text">
                      {room.name}
                      {!room.isActive && (
                        <span className="mt-1 block font-normal text-text-subtle">
                          Inactive
                        </span>
                      )}
                    </th>
                    {room.dates.map((night) => (
                      <td key={night.date} className="p-2">
                        <button
                          type="button"
                          disabled={!room.isActive || busy || pending}
                          aria-label={`Edit ${room.name} ${night.date.slice(0, 10)}`}
                          onClick={() => editNight(room.roomId, night.date)}
                          className="w-full min-w-32 space-y-2 rounded-lg border border-border bg-surface p-3 text-left hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Badge
                            variant={
                              night.status === "Available"
                                ? "success"
                                : night.status === "Booked"
                                  ? "warning"
                                  : night.status === "Blocked"
                                    ? "danger"
                                    : "neutral"
                            }
                          >
                            {night.status === "Available"
                              ? `${night.availableUnits} available`
                              : night.status}
                          </Badge>
                          <span className="block font-semibold text-text">
                            {formatMoney(night.pricePerNight, night.currency)}
                          </span>
                          <span className="block text-text-muted">
                            {night.bookedUnits} booked · {night.heldUnits} held
                          </span>
                          {night.blockReason && (
                            <span className="block max-w-40 whitespace-normal text-danger">
                              {night.blockReason}
                            </span>
                          )}
                          {night.reservations.length > 0 && (
                            <span className="block text-primary">
                              {night.reservations.length} reservations
                            </span>
                          )}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {calendar && calendar.rooms.length > 0 && !activeRooms.length && (
        <Alert variant="info">
          All rooms are inactive. Reactivate a room in{" "}
          <Link href="/moderator/hotel/rooms" className="underline">
            Rooms
          </Link>{" "}
          before updating its availability.
        </Alert>
      )}
      {activeRooms.length > 0 && (
        <Card id="availability-editor" className="scroll-mt-24 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-text">
              Edit availability range
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              Initialize a new range once. Use update for dates that already
              exist; overlapping initialization is rejected as a whole.
            </p>
          </div>
          <form onSubmit={submit}>
            <fieldset disabled={!ready} className="min-w-0 w-full space-y-5">
              <fieldset
                disabled={busy || pending}
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <Select
                  label="Room"
                  required
                  value={roomId}
                  onChange={(event) => setRoomId(event.target.value)}
                  options={activeRooms.map((room) => ({
                    value: room.roomId,
                    label: room.name,
                  }))}
                />
                <Select
                  label="Operation"
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                  options={[
                    { value: "update", label: "Update initialized nights" },
                    { value: "initialize", label: "Initialize new nights" },
                  ]}
                />
                <Input
                  label="Nightly units"
                  type="number"
                  min={reservedFloor}
                  max={10000}
                  value={units}
                  onChange={(event) => setUnits(event.target.value)}
                  placeholder="Leave unchanged / use room total"
                  hint="Cannot exceed room total or drop below booked + held."
                />
                <Input
                  label="Start date (inclusive)"
                  type="date"
                  required
                  value={range.start}
                  onChange={(event) =>
                    setRange((current) => ({
                      ...current,
                      start: event.target.value,
                    }))
                  }
                />
                <Input
                  label="End date (exclusive)"
                  type="date"
                  required
                  value={range.end}
                  onChange={(event) =>
                    setRange((current) => ({
                      ...current,
                      end: event.target.value,
                    }))
                  }
                />
                <Select
                  label="Nightly pricing"
                  value={priceMode}
                  onChange={(event) => setPriceMode(event.target.value)}
                  options={[
                    {
                      value: "unchanged",
                      label: "Leave unchanged / use base price",
                    },
                    { value: "override", label: "Set nightly override" },
                    { value: "base", label: "Restore room base price" },
                  ]}
                />
                {priceMode === "override" && (
                  <Input
                    label={`Price override (${selectedRoom?.dates[0]?.currency ?? "USD"})`}
                    type="number"
                    required
                    min="0.01"
                    max={1000000}
                    step="0.01"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                  />
                )}
                <Select
                  label="Blocked dates"
                  value={blocked}
                  onChange={(event) => setBlocked(event.target.value)}
                  options={[
                    {
                      value: "unchanged",
                      label: "Leave unchanged / available",
                    },
                    { value: "block", label: "Block selected dates" },
                    { value: "unblock", label: "Unblock selected dates" },
                  ]}
                />
              </fieldset>
              {blocked === "block" && (
                <Textarea
                  label="Block reason"
                  maxLength={500}
                  rows={2}
                  value={reason}
                  disabled={busy}
                  onChange={(event) => setReason(event.target.value)}
                />
              )}
              <p className="text-xs text-text-muted">
                Largest booked + held allocation visible in this range:{" "}
                {reservedFloor}. The server rechecks every affected night and
                reservation atomically.
              </p>
              {selectedNights.some(
                (night) => night.reservations.length > 0,
              ) && (
                <div className="rounded-lg bg-info-soft p-3 text-xs text-info">
                  <p className="mb-2 font-semibold">
                    Reservations in the selected range
                  </p>
                  {selectedNights
                    .filter((night) => night.reservations.length)
                    .map((night) => (
                      <p key={night.date}>
                        {night.date.slice(0, 10)}:{" "}
                        {night.reservations
                          .map(
                            (reservation) =>
                              `${reservation.bookingReference} (${reservation.status})`,
                          )
                          .join(", ")}
                      </p>
                    ))}
                </div>
              )}
              <Button type="submit" isLoading={busy} disabled={pending}>
                {mode === "initialize"
                  ? "Initialize availability"
                  : "Save availability changes"}
              </Button>
            </fieldset>
          </form>
        </Card>
      )}
      <ConfirmDialog
        open={Boolean(staged)}
        onClose={() => {
          if (!busy) setStaged(null);
        }}
        onConfirm={() => {
          if (staged) return apply(staged);
        }}
        title="Close these dates to bookings?"
        description={`Apply blocking or zero inventory to ${selectedRoom?.name ?? "this room"} from ${staged?.startDate ?? ""} up to, but excluding, ${staged?.endDate ?? ""}. Active reservations are protected by the server.`}
        confirmLabel="Apply date closure"
        variant="danger"
        isLoading={busy}
      />
    </div>
  );
}
