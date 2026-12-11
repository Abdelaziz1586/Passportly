"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { ClipboardList } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  Pagination,
  Select,
} from "@/components/ui";
import {
  getBookingStatusVariant,
  getPaymentStatusVariant,
} from "@/config/theme";
import {
  reservationFilterError,
  reservationHref,
  reservationStatusLabel as label,
  type HotelReservation,
  type HotelReservationPage,
  type ReservationFilters,
} from "@/lib/api/hotel-reservations";
import { BookingStatus } from "@/types/enums";
const date = (value: string) =>
  new Date(value).toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const money = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(
      value,
    );
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
};
export function ReservationManagementTable({
  filters,
  data,
  error,
}: {
  filters: ReservationFilters;
  data: HotelReservationPage | null;
  error: string | null;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const router = useRouter();
  const [form, setForm] = useState(filters);
  const [validation, setValidation] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useState<HotelReservation | null>(null);
  const update = (key: keyof ReservationFilters, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  function submit(event: FormEvent) {
    event.preventDefault();
    const next = { ...form, page: "1" };
    const message = reservationFilterError(next);
    setValidation(message);
    if (!message) startTransition(() => router.push(reservationHref(next)));
  }
  function reset() {
    const next = {
      status: "",
      startDate: "",
      endDate: "",
      sortBy: "checkInDate",
      sortOrder: "asc",
      page: "1",
      limit: "10",
    };
    setForm(next);
    setValidation(null);
    startTransition(() => router.push(reservationHref(next)));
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
        <p className="mt-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
          <ClipboardList className="h-4 w-4" /> Reservation desk
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">
          Every guest. Every stay.
        </h1>
        <p className="mt-3 text-sm text-text-muted">
          Your assigned hotel&apos;s reservations, with separate booking and
          payment statuses.
        </p>
      </header>
      <Card>
        <form onSubmit={submit}>
          <fieldset disabled={!ready} className="min-w-0 w-full space-y-4">
            <fieldset
              disabled={pending}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <Select
                label="Booking status"
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
                options={[
                  { value: "", label: "All booking statuses" },
                  ...Object.values(BookingStatus).map((value) => ({
                    value,
                    label: label(value),
                  })),
                ]}
              />
              <Input
                label="Stay overlaps from"
                type="date"
                value={form.startDate}
                onChange={(event) => update("startDate", event.target.value)}
              />
              <Input
                label="Stay overlaps until (exclusive)"
                type="date"
                value={form.endDate}
                onChange={(event) => update("endDate", event.target.value)}
              />
              <Select
                label="Rows per page"
                value={form.limit}
                onChange={(event) => update("limit", event.target.value)}
                options={["10", "25", "50"].map((value) => ({
                  value,
                  label: value,
                }))}
              />
              <Select
                label="Sort reservations"
                value={form.sortBy}
                onChange={(event) => update("sortBy", event.target.value)}
                options={[
                  { value: "checkInDate", label: "Check-in date" },
                  { value: "checkOutDate", label: "Check-out date" },
                  { value: "createdAt", label: "Date created" },
                  { value: "status", label: "Booking status" },
                ]}
              />
              <Select
                label="Sort order"
                value={form.sortOrder}
                onChange={(event) => update("sortOrder", event.target.value)}
                options={[
                  { value: "asc", label: "Ascending" },
                  { value: "desc", label: "Descending" },
                ]}
              />
            </fieldset>
            <p className="text-xs text-text-muted">
              Stay-overlap filters use UTC dates and apply across all
              reservations. The end date is excluded.
            </p>
            <div className="flex gap-3">
              <Button type="submit" isLoading={pending}>
                Apply filters
              </Button>
              <Button variant="ghost" onClick={reset} disabled={pending}>
                Reset filters
              </Button>
            </div>
          </fieldset>
        </form>
      </Card>
      <ErrorBanner
        message={validation || error}
        onRetry={() => startTransition(() => router.refresh())}
      />
      {pending && (
        <p role="status" className="text-sm text-primary">
          Loading matching reservations…
        </p>
      )}
      {data && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">
            {data.total} {data.total === 1 ? "reservation" : "reservations"}
          </h2>
          <p className="text-xs text-text-muted">
            Payment “Not recorded” means no valid linked payment status was
            returned.
          </p>
        </div>
      )}
      {data && !data.data.length && (
        <EmptyState
          title={
            data.total
              ? "No reservations on this page"
              : "No reservations match these filters"
          }
          description={
            data.total
              ? "Return to the first page of the filtered results."
              : "Try a different date range or booking status."
          }
          action={
            <Button
              onClick={
                data.total
                  ? () =>
                      startTransition(() =>
                        router.push(reservationHref({ ...filters, page: "1" })),
                      )
                  : reset
              }
            >
              {data.total ? "First page" : "Reset filters"}
            </Button>
          }
        />
      )}
      {data && data.data.length > 0 && (
        <Card padded={false} className="min-w-0 overflow-hidden">
          <p className="border-b border-border px-5 py-3 text-xs text-text-muted lg:hidden">
            Scroll horizontally to view every column.
          </p>
          <div className="relative max-w-full overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <caption className="sr-only">
                Assigned hotel reservations and their current booking and
                payment statuses
              </caption>
              <thead className="border-b border-border bg-surface-muted text-xs text-text-muted">
                <tr>
                  {[
                    "Booking",
                    "Guest",
                    "Stay (UTC)",
                    "Rooms",
                    "Booking status",
                    "Payment status",
                    "Total",
                    "",
                  ].map((heading, index) => (
                    <th
                      key={index}
                      scope="col"
                      className="px-4 py-3 font-semibold"
                    >
                      {heading || <span className="sr-only">Details</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.map((booking) => (
                  <tr
                    key={booking._id}
                    className="text-text hover:bg-primary-soft/40"
                  >
                    <td className="px-4 py-4">
                      <span className="font-mono text-xs font-semibold">
                        {booking.bookingReference}
                      </span>
                      {booking.createdAt && (
                        <p className="mt-1 text-xs text-text-subtle">
                          Created {date(booking.createdAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium">{booking.primaryGuestName}</p>
                      <p className="mt-1 text-xs text-text-muted">
                        {booking.guestCount} guests
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <p>{date(booking.checkInDate)}</p>
                      <p className="mt-1 text-xs text-text-muted">
                        to {date(booking.checkOutDate)} · {booking.nights}{" "}
                        nights
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {booking.rooms.map((room, index) => (
                        <p
                          key={`${room.room}-${index}`}
                          className="mb-1 text-xs"
                        >
                          {room.roomName} × {room.quantity}
                        </p>
                      ))}
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant={getBookingStatusVariant(booking.status)}>
                        {label(booking.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      {booking.paymentStatus ? (
                        <Badge
                          variant={getPaymentStatusVariant(
                            booking.paymentStatus,
                          )}
                        >
                          {label(booking.paymentStatus)}
                        </Badge>
                      ) : (
                        <Badge>Not recorded</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-medium">
                      {money(booking.totalPrice, booking.currency)}
                    </td>
                    <td className="px-4 py-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelected(booking)}
                        aria-label={`View ${booking.bookingReference}`}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          onPageChange={(page) =>
            startTransition(() =>
              router.push(reservationHref({ ...filters, page: String(page) })),
            )
          }
        />
      )}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.bookingReference}
        description="Reservation details for your assigned hotel."
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="max-h-[70vh] space-y-5 overflow-y-auto px-1">
            <div className="flex flex-wrap gap-2">
              <Badge variant={getBookingStatusVariant(selected.status)}>
                {label(selected.status)}
              </Badge>
              <Badge
                variant={
                  selected.paymentStatus
                    ? getPaymentStatusVariant(selected.paymentStatus)
                    : "neutral"
                }
              >
                {selected.paymentStatus
                  ? label(selected.paymentStatus)
                  : "Payment not recorded"}
              </Badge>
            </div>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-text-muted">Primary guest</dt>
                <dd className="mt-1 text-text">{selected.primaryGuestName}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Contact</dt>
                <dd className="mt-1 break-words text-text">
                  {selected.primaryGuestEmail || "No email returned"}
                  {selected.primaryGuestPhone && (
                    <p className="mt-1">{selected.primaryGuestPhone}</p>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Stay dates (UTC)</dt>
                <dd className="mt-1 text-text">
                  {date(selected.checkInDate)} → {date(selected.checkOutDate)}
                  <p className="mt-1 text-xs text-text-muted">
                    {selected.nights} nights · {selected.guestCount} guests
                  </p>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Reservation total</dt>
                <dd className="mt-1 font-semibold text-text">
                  {money(selected.totalPrice, selected.currency)}
                </dd>
              </div>
            </dl>
            <div className="space-y-3">
              <h3 className="font-semibold text-text">Reserved rooms</h3>
              {selected.rooms.map((room, index) => (
                <div
                  key={`${room.room}-${index}`}
                  className="rounded-lg border border-border p-3"
                >
                  <p className="text-sm font-medium text-text">
                    {room.roomName} × {room.quantity}
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    {room.adults !== undefined && room.adults !== null
                      ? `${room.adults} ${room.adults === 1 ? "adult" : "adults"}`
                      : "Unspecified adults"}{" "}
                    · {room.childrenAges?.length ?? 0}{" "}
                    {(room.childrenAges?.length ?? 0) === 1 ? "child" : "children"}
                    {room.childrenAges?.length
                      ? ` (ages ${room.childrenAges.join(", ")})`
                      : ""}
                  </p>
                  {typeof room.subtotal === "number" && (
                    <p className="mt-2 text-sm text-text">
                      {money(room.subtotal, selected.currency)}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {selected.specialRequests && (
              <div>
                <h3 className="text-sm font-semibold text-text">
                  Special requests
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm text-text-muted">
                  {selected.specialRequests}
                </p>
              </div>
            )}
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close details
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
