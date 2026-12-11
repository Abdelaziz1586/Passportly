"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  PageLoading,
  Pagination,
  Select,
  useToast,
} from "@/components/ui";
import { getErrorMessage } from "@/lib/api/client";
import { listFlightBookings, listHotelBookings } from "@/lib/api/bookings";
import {
  downloadItineraryPdf,
  itineraryExtrasApi,
  type ExtrasItinerary,
} from "@/lib/api/itinerary-extras";
import { BookingStatus, BookingType } from "@/types/enums";

interface BookingChoice {
  id: string;
  reference: string;
  description: string;
  amount: number;
  currency: string;
}
export function ItineraryExtrasPanel({
  initial,
}: {
  initial: ExtrasItinerary;
}) {
  const { toast } = useToast();
  const [plan, setPlan] = useState(initial);
  const [kind, setKind] = useState(BookingType.FLIGHT);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [bookings, setBookings] = useState<BookingChoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [reload, setReload] = useState(0);
  const [confirm, setConfirm] = useState<BookingChoice | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setListError("");
    setBookings([]);
    async function load() {
      try {
        if (kind === BookingType.FLIGHT) {
          const result = await listFlightBookings({
            page,
            limit: 20,
            status: BookingStatus.CONFIRMED,
          });
          if (active) {
            setBookings(
              result.data
                .filter((booking) => booking.status === BookingStatus.CONFIRMED)
                .map((booking) => ({
                  id: booking.id,
                  reference: booking.bookingReference,
                  description: `${booking.tripType.replaceAll("_", " ")} · ${booking.passengerCounts.adults} adult(s)`,
                  amount: booking.totalPrice,
                  currency: booking.currency,
                })),
            );
            setTotalPages(result.meta.totalPages);
          }
        } else {
          const result = await listHotelBookings({
            page,
            limit: 20,
            status: BookingStatus.CONFIRMED,
          });
          if (active) {
            setBookings(
              result.data
                .filter((booking) => booking.status === BookingStatus.CONFIRMED)
                .map((booking) => ({
                  id: booking.id,
                  reference: booking.bookingReference,
                  description: `${booking.hotelName || "Hotel stay"} · ${booking.checkInDate.slice(0, 10)} – ${booking.checkOutDate.slice(0, 10)}`,
                  amount: booking.totalPrice,
                  currency: booking.currency,
                })),
            );
            setTotalPages(result.meta.totalPages);
          }
        }
      } catch (err) {
        if (active) setListError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [kind, page, reload]);
  async function attach() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    try {
      setPlan(await itineraryExtrasApi.attach(plan._id, kind, confirm.id));
      setConfirm(null);
      toast({ title: "Confirmed booking attached", variant: "success" });
    } catch (err) {
      setError(getErrorMessage(err));
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }
  async function download() {
    setDownloading(true);
    setError("");
    try {
      await downloadItineraryPdf(plan._id);
      toast({ title: "Your itinerary PDF is ready", variant: "success" });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  }
  const attached =
    kind === BookingType.FLIGHT
      ? plan.attachedFlightBookings
      : plan.attachedHotelBookings;
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <Link
          className="text-primary underline"
          href={`/itineraries/${plan._id}`}
        >
          ← Day planner
        </Link>
        <p className="text-sm font-semibold text-primary">{plan.title}</p>
        <h1 className="text-3xl font-bold text-text">
          Keep your trip together
        </h1>
        <p className="text-text-muted">
          Connect confirmed bookings and take your day-by-day plan with you.
        </p>
      </header>
      <ErrorBanner message={error} />
      <Card className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h2 className="text-xl font-semibold text-text">
            Your itinerary, offline
          </h2>
          <p className="mt-2 text-sm text-text-muted">
            Download a PDF of your days, activities, budget entries and
            transport costs.
          </p>
        </div>
        <Button onClick={() => void download()} isLoading={downloading}>
          Download PDF
        </Button>
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl font-semibold text-text">Attached bookings</h2>
        <div className="flex flex-wrap gap-3">
          <Badge variant="info">
            {plan.attachedFlightBookings.length} flight bookings
          </Badge>
          <Badge variant="info">
            {plan.attachedHotelBookings.length} hotel bookings
          </Badge>
        </div>
        {!plan.attachedFlightBookings.length &&
          !plan.attachedHotelBookings.length && (
            <p className="text-sm text-text-muted">
              No bookings are attached yet.
            </p>
          )}
        <ul className="space-y-2 text-sm">
          {plan.attachedFlightBookings.map((id, index) => (
            <li key={id}>
              <Link
                href={`/bookings/flights/${id}`}
                className="text-primary underline"
              >
                View attached flight booking {index + 1}
              </Link>
            </li>
          ))}
          {plan.attachedHotelBookings.map((id, index) => (
            <li key={id}>
              <Link
                href={`/bookings/hotels/${id}`}
                className="text-primary underline"
              >
                View attached hotel booking {index + 1}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="space-y-5">
        <h2 className="text-xl font-semibold text-text">
          Choose a confirmed booking
        </h2>
        <Alert>
          Only your confirmed bookings can be attached. Attaching a booking does
          not create a payment or change its reservation status.
        </Alert>
        <div className="max-w-xs">
          <Select
            label="Booking type"
            value={kind}
            disabled={busy}
            onChange={(event) => {
              setKind(event.target.value as BookingType);
              setPage(1);
              setTotalPages(0);
            }}
            options={[
              { value: BookingType.FLIGHT, label: "Flight bookings" },
              { value: BookingType.HOTEL, label: "Hotel bookings" },
            ]}
          />
        </div>
        <ErrorBanner
          message={listError}
          onRetry={() => setReload((value) => value + 1)}
        />
        {loading ? (
          <PageLoading message="Finding your confirmed bookings..." />
        ) : (
          <>
            {!bookings.length && !listError && (
              <EmptyState
                title="No confirmed bookings on this page"
                description="Complete a flight or hotel booking first, or check another page."
                action={
                  <Link
                    className="text-primary underline"
                    href={
                      kind === BookingType.FLIGHT
                        ? "/bookings/flights"
                        : "/bookings/hotels"
                    }
                  >
                    View my bookings
                  </Link>
                }
              />
            )}
            {bookings.map((booking) => (
              <article
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"
              >
                <div>
                  <h3 className="font-semibold text-text">
                    {booking.reference}
                  </h3>
                  <p className="text-sm text-text-muted">
                    {booking.description}
                  </p>
                  <p className="text-sm text-text-muted">
                    {booking.amount.toFixed(2)} {booking.currency}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    className="text-sm text-primary underline"
                    href={`/bookings/${kind === BookingType.FLIGHT ? "flights" : "hotels"}/${booking.id}`}
                  >
                    Details
                  </Link>
                  <Button
                    variant="outline"
                    disabled={busy || attached.includes(booking.id)}
                    onClick={() => setConfirm(booking)}
                  >
                    {attached.includes(booking.id)
                      ? "Already attached"
                      : "Attach to this trip"}
                  </Button>
                </div>
              </article>
            ))}
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => !busy && setConfirm(null)}
        onConfirm={attach}
        title="Attach this confirmed booking?"
        description={`Add booking ${confirm?.reference || ""} to “${plan.title}”.`}
        confirmLabel="Attach booking"
        variant="primary"
        isLoading={busy}
      />
    </section>
  );
}
