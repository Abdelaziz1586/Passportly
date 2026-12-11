"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { BedDouble, Plus } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Pagination,
  Textarea,
  useToast,
} from "@/components/ui";
import { getErrorMessage } from "@/lib/api/client";
import {
  hotelRoomManagementApi as api,
  type ManagedRoom,
} from "@/lib/api/hotel-room-management";
import type { PaginatedResponse } from "@/types/api";
const empty = {
  name: "",
  roomType: "",
  description: "",
  numberOfBeds: "1",
  bedConfiguration: "",
  maxOccupancy: "2",
  maxAdults: "2",
  maxChildren: "0",
  basePricePerNight: "100",
  totalUnits: "1",
  amenities: "",
};
type Form = typeof empty;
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
export function RoomManagementWorkspace({
  hotelId,
  data,
  error,
}: {
  hotelId: string;
  data: PaginatedResponse<ManagedRoom> | null;
  error: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedRoom | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<ManagedRoom | null>(null);
  const update = (key: keyof Form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  function edit(room: ManagedRoom | null) {
    setEditing(room);
    setForm(
      room
        ? {
            name: room.name,
            roomType: room.roomType,
            description: room.description ?? "",
            numberOfBeds: String(room.numberOfBeds),
            bedConfiguration: room.bedConfiguration ?? "",
            maxOccupancy: String(room.maxOccupancy),
            maxAdults: String(room.maxAdults ?? 1),
            maxChildren: String(room.maxChildren ?? 0),
            basePricePerNight: String(room.basePricePerNight),
            totalUnits: String(room.totalUnits),
            amenities: room.amenities.join(", "),
          }
        : empty,
    );
    setFormError(null);
    setOpen(true);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    for (const key of [
      "numberOfBeds",
      "maxOccupancy",
      "maxAdults",
      "maxChildren",
      "totalUnits",
    ] as const) {
      const min = key === "maxChildren" ? 0 : 1;
      const max = key === "totalUnits" ? 10000 : 100;
      if (
        !/^\d+$/.test(form[key]) ||
        Number(form[key]) < min ||
        Number(form[key]) > max
      ) {
        setFormError(
          `Enter valid whole numbers for capacity, beds and units (up to ${max}).`,
        );
        return;
      }
    }
    if (
      Number(form.maxAdults) > Number(form.maxOccupancy) ||
      Number(form.maxChildren) > Number(form.maxOccupancy)
    ) {
      setFormError("Adult and child capacity cannot exceed maximum occupancy.");
      return;
    }
    if (
      !form.name.trim() ||
      !form.roomType.trim() ||
      !/^\d+(?:\.\d{1,2})?$/.test(form.basePricePerNight) ||
      Number(form.basePricePerNight) <= 0 ||
      Number(form.basePricePerNight) > 1000000
    ) {
      setFormError(
        "Enter a room name, type, and positive price with at most 2 decimals.",
      );
      return;
    }
    const amenities = [
      ...new Set(
        form.amenities
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ];
    if (amenities.length > 50 || amenities.some((item) => item.length > 80)) {
      setFormError("Use at most 50 amenities, each up to 80 characters.");
      return;
    }
    const fields = {
      name: form.name.trim(),
      roomType: form.roomType.trim(),
      description: form.description.trim(),
      numberOfBeds: Number(form.numberOfBeds),
      bedConfiguration: form.bedConfiguration.trim(),
      maxOccupancy: Number(form.maxOccupancy),
      maxAdults: Number(form.maxAdults),
      maxChildren: Number(form.maxChildren),
      basePricePerNight: Number(form.basePricePerNight),
      totalUnits: Number(form.totalUnits),
      amenities,
    };
    setBusy(true);
    try {
      if (editing) await api.update(hotelId, editing._id, fields);
      else await api.create(hotelId, fields);
      setOpen(false);
      toast({
        title: editing ? "Room updated" : "Room created",
        variant: "success",
      });
      startTransition(() => router.refresh());
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to save this room."));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const result = await api.remove(hotelId, deleting._id);
      setDeleting(null);
      toast({
        title: result.deactivated
          ? "Room deactivated; booking history preserved"
          : "Room deleted",
        variant: "success",
      });
      startTransition(() => router.refresh());
    } catch (err) {
      setDeleting(null);
      setActionError(getErrorMessage(err, "Unable to remove this room."));
    } finally {
      setBusy(false);
    }
  }
  async function reactivate(room: ManagedRoom) {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await api.update(hotelId, room._id, { isActive: true });
      toast({ title: "Room reactivated", variant: "success" });
      startTransition(() => router.refresh());
    } catch (err) {
      setActionError(getErrorMessage(err, "Unable to reactivate this room."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6" aria-busy={pending}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/moderator/hotel"
            className="text-sm font-medium text-primary hover:underline"
          >
            ← Hotel workspace
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-text">
            Rooms that fit every stay.
          </h1>
          <p className="mt-3 text-sm text-text-muted">
            Manage active and inactive rooms, capacity, and base nightly prices.
          </p>
        </div>
        <Button onClick={() => edit(null)} disabled={busy || pending}>
          <Plus className="h-4 w-4" /> Add room
        </Button>
      </header>
      <ErrorBanner
        message={error || actionError}
        onRetry={() => startTransition(() => router.refresh())}
      />
      {pending && (
        <p role="status" className="text-sm text-primary">
          Refreshing room inventory…
        </p>
      )}
      {data && !data.data.length && (
        <EmptyState
          title={
            data.total ? "No rooms on this page" : "Your first room starts here"
          }
          description="Create a room, then initialize its nightly availability so guests can book it."
          action={
            data.total ? (
              <Button onClick={() => router.push("/moderator/hotel/rooms")}>
                First page
              </Button>
            ) : (
              <Button onClick={() => edit(null)}>Create a room</Button>
            )
          }
        />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.data.map((room) => (
          <Card key={room._id} className="space-y-4">
            <div className="flex justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-text">
                <BedDouble className="h-5 w-5 text-primary" />
                {room.name}
              </h2>
              <Badge variant={room.isActive ? "success" : "neutral"}>
                {room.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-text-muted">
              {room.roomType} ·{" "}
              {room.bedConfiguration ||
                `${room.numberOfBeds} ${room.numberOfBeds === 1 ? "bed" : "beds"}`}
            </p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-text-muted">Maximum guests</dt>
                <dd className="mt-1 text-text">
                  {room.maxOccupancy} ({room.maxAdults ?? 1}{" "}
                  {(room.maxAdults ?? 1) === 1 ? "adult" : "adults"} /{" "}
                  {room.maxChildren ?? 0}{" "}
                  {(room.maxChildren ?? 0) === 1 ? "child" : "children"})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Base price / night</dt>
                <dd className="mt-1 font-semibold text-text">
                  {formatMoney(room.basePricePerNight, room.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Total units</dt>
                <dd className="mt-1 text-text">{room.totalUnits}</dd>
              </div>
            </dl>
            {room.description && (
              <p className="text-sm text-text-muted">{room.description}</p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {room.amenities.map((amenity) => (
                <Badge key={amenity}>{amenity}</Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() => edit(room)}
                disabled={busy || pending}
              >
                Edit {room.name}
              </Button>
              {!room.isActive && (
                <Button
                  size="sm"
                  onClick={() => reactivate(room)}
                  disabled={busy || pending}
                >
                  Reactivate
                </Button>
              )}
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleting(room)}
                disabled={busy || pending}
              >
                Delete {room.name}
              </Button>
              <Link
                href={`/moderator/hotel/availability?roomId=${room._id}`}
                className="self-center px-2 text-sm font-medium text-primary hover:underline"
              >
                Nightly availability ↗
              </Link>
            </div>
          </Card>
        ))}
      </div>
      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          onPageChange={(page) =>
            startTransition(() =>
              router.push(`/moderator/hotel/rooms?page=${page}`),
            )
          }
        />
      )}
      <Modal
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={editing ? "Edit room" : "Create room"}
        description="Base prices apply unless a nightly override is set. Existing booking prices are preserved."
        maxWidthClass="max-w-3xl"
      >
        <form
          onSubmit={save}
          className="max-h-[70vh] space-y-4 overflow-y-auto px-1"
        >
          <ErrorBanner message={formError} />
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Room name"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
            />
            <Input
              label="Room type"
              required
              maxLength={100}
              value={form.roomType}
              onChange={(event) => update("roomType", event.target.value)}
            />
            <Input
              label="Beds"
              required
              type="number"
              min={1}
              max={100}
              value={form.numberOfBeds}
              onChange={(event) => update("numberOfBeds", event.target.value)}
            />
            <Input
              label="Bed configuration"
              maxLength={200}
              value={form.bedConfiguration}
              onChange={(event) =>
                update("bedConfiguration", event.target.value)
              }
            />
            <Input
              label="Maximum occupancy"
              required
              type="number"
              min={1}
              max={100}
              value={form.maxOccupancy}
              onChange={(event) => update("maxOccupancy", event.target.value)}
            />
            <Input
              label="Maximum adults"
              required
              type="number"
              min={1}
              max={100}
              value={form.maxAdults}
              onChange={(event) => update("maxAdults", event.target.value)}
            />
            <Input
              label="Maximum children"
              required
              type="number"
              min={0}
              max={100}
              value={form.maxChildren}
              onChange={(event) => update("maxChildren", event.target.value)}
            />
            <Input
              label="Total units"
              required
              type="number"
              min={1}
              max={10000}
              value={form.totalUnits}
              onChange={(event) => update("totalUnits", event.target.value)}
            />
            <Input
              label={`Base price per night (${editing?.currency ?? data?.data[0]?.currency ?? "USD"})`}
              required
              type="number"
              min="0.01"
              max={1000000}
              step="0.01"
              value={form.basePricePerNight}
              onChange={(event) =>
                update("basePricePerNight", event.target.value)
              }
            />
            <Input
              label="Amenities"
              value={form.amenities}
              onChange={(event) => update("amenities", event.target.value)}
            />
          </fieldset>
          <Textarea
            label="Room description"
            rows={3}
            maxLength={3000}
            disabled={busy}
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={busy}>
              Save room
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        onConfirm={remove}
        title={`Delete ${deleting?.name ?? "this room"}?`}
        description="The server rejects removal while active future reservations or holds exist. Historical bookings are preserved by deactivating the room; unused rooms are deleted."
        confirmLabel="Delete room"
        variant="danger"
        isLoading={busy}
      />
    </div>
  );
}
