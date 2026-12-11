"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { ArrowRight, BedDouble, Building2, MapPin, Star } from "lucide-react";
import { FavouriteButton } from "@/components/favourites/FavouriteButton";
import { ReportContentSlot } from "@/components/slots/ReportContentSlot";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Pagination,
} from "@/components/ui";
import { resolveAssetUrl } from "@/lib/api/client";
import {
  validateDetailStay,
  type AvailableHotelRoom,
  type DetailStay,
  type HotelCalendar,
  type HotelDetail,
  type HotelReviewPage,
} from "@/lib/api/hotel-details";
import type { PaginatedResponse } from "@/types/api";
import { FavouriteTargetType, ReportTargetType } from "@/types/enums";

interface Props {
  hotel: HotelDetail;
  stay: DetailStay;
  initialError: string | null;
  rooms: PaginatedResponse<AvailableHotelRoom> | null;
  roomError: string | null;
  calendar: HotelCalendar | null;
  calendarError: string | null;
  reviews: HotelReviewPage | null;
  reviewError: string | null;
}
interface Selection {
  room: AvailableHotelRoom;
  adults: string;
  children: string;
}
const money = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
};
const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export function HotelDetailView({
  hotel,
  stay,
  initialError,
  rooms,
  roomError,
  calendar,
  calendarError,
  reviews,
  reviewError,
}: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const router = useRouter();
  const search = useSearchParams();
  const [form, setForm] = useState(stay);
  const [error, setError] = useState(initialError);
  const [selected, setSelected] = useState<Record<string, Selection>>({});
  const [reserveError, setReserveError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const values = Object.values(selected);
  const total = values.reduce((sum, item) => sum + item.room.totalStayPrice, 0);
  function navigate(changes: Record<string, string>) {
    const next = new URLSearchParams(search.toString());
    for (const [key, value] of Object.entries(changes)) next.set(key, value);
    startTransition(() => router.push(`/hotels/${hotel._id}?${next}`));
  }
  function checkStay(event: FormEvent) {
    event.preventDefault();
    const message = validateDetailStay(form);
    setError(message);
    if (!message)
      navigate({
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: form.guests,
        roomPage: "1",
      });
  }
  function toggle(room: AvailableHotelRoom) {
    setReserveError(null);
    setSelected((current) => {
      const next = { ...current };
      if (next[room._id]) delete next[room._id];
      else
        next[room._id] = {
          room,
          adults: String(Math.min(2, room.maxAdults ?? room.maxOccupancy)),
          children: "",
        };
      return next;
    });
  }
  function reserve() {
    const payload: {
      roomId: string;
      adults: number;
      childrenAges: number[];
    }[] = [];
    let guestCount = 0;
    let adultCount = 0;
    if (!values.length || values.length > 50) {
      setReserveError("Select between 1 and 50 rooms.");
      return;
    }
    for (const item of values) {
      const ages = item.children.trim()
        ? item.children.split(",").map((age) => age.trim())
        : [];
      const children = ages.map(Number);
      const adults = Number(item.adults);
      if (
        !/^\d+$/.test(item.adults) ||
        adults > Math.min(100, item.room.maxAdults ?? item.room.maxOccupancy) ||
        children.length > (item.room.maxChildren ?? 0) ||
        ages.some((age) => !/^\d+$/.test(age) || Number(age) > 17) ||
        adults + children.length < 1 ||
        adults + children.length > item.room.maxOccupancy
      ) {
        setReserveError(
          `Check guest allocation for ${item.room.name}. Respect adult, child, and total capacity; child ages must be 0–17.`,
        );
        return;
      }
      if (children.length && !hotel.policies.childrenAllowed) {
        setReserveError("This hotel does not allow children.");
        return;
      }
      guestCount += adults + children.length;
      adultCount += adults;
      payload.push({ roomId: item.room._id, adults, childrenAges: children });
    }
    if (!adultCount || guestCount !== Number(stay.guests)) {
      setReserveError(
        `Allocate exactly ${stay.guests} guests, including at least one adult, across the selected rooms.`,
      );
      return;
    }
    const params = new URLSearchParams({
      hotelId: hotel._id,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      guests: stay.guests,
      rooms: JSON.stringify(payload),
    });
    router.push(`/bookings/hotels/new?${params}`);
  }
  return (
    <div className="space-y-7" aria-busy={pending}>
      <Link
        href="/hotels"
        className="text-sm font-medium text-primary hover:underline"
      >
        ← Search hotels
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-1 text-sm font-semibold text-accent">
            <Star className="h-4 w-4 fill-current" /> {hotel.starRating}-star
            hotel
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
            {hotel.name}
          </h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-text-muted">
            <MapPin className="h-4 w-4 shrink-0" />
            {hotel.address} ·{" "}
            {[hotel.cityName, hotel.countryCode].filter(Boolean).join(", ")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            {hotel.reviewCount
              ? `${hotel.averageRating.toFixed(1)} / 5 · ${hotel.reviewCount} reviews`
              : "Be the first to review"}
          </Badge>
          <FavouriteButton
            targetType={FavouriteTargetType.HOTEL}
            targetId={hotel._id}
            label="Save Hotel"
          />
        </div>
      </header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {hotel.images.length ? (
          hotel.images.map((photo, index) => {
            const src = resolveAssetUrl(photo.url);
            return (
              <div
                key={photo.url}
                className="relative flex h-60 items-center justify-center overflow-hidden rounded-xl bg-surface-muted text-primary"
              >
                {src ? (
                  <Image
                    src={src}
                    alt={`${hotel.name} · photo ${index + 1}`}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                    priority={index === 0}
                  />
                ) : (
                  <Building2
                    className="h-12 w-12 opacity-40"
                    aria-label="Hotel photo unavailable"
                  />
                )}
              </div>
            );
          })
        ) : (
          <div className="flex h-48 items-center justify-center rounded-xl border border-border bg-primary-soft text-primary sm:col-span-2 lg:col-span-3">
            <Building2
              className="h-16 w-16 opacity-40"
              aria-label="Hotel photos not yet available"
            />
          </div>
        )}
      </div>
      <Card>
        <h2 className="text-xl font-bold text-text">
          A little about your stay
        </h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-text-muted">
          {hotel.description ||
            "Contact the hotel for more information about your stay."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {hotel.amenities.map((item) => (
            <Badge key={item}>{item}</Badge>
          ))}
        </div>
      </Card>
      <section className="space-y-4" aria-labelledby="rooms-title">
        <h2 id="rooms-title" className="text-2xl font-bold text-text">
          Choose your rooms
        </h2>
        <Card>
          <form onSubmit={checkStay}>
            <fieldset
              disabled={!ready}
              className="min-w-0 w-full grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <Input
                type="date"
                label="Check-in"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={form.checkIn}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    checkIn: event.target.value,
                  }))
                }
              />
              <Input
                type="date"
                label="Check-out"
                required
                min={form.checkIn}
                value={form.checkOut}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    checkOut: event.target.value,
                  }))
                }
              />
              <Input
                type="number"
                label="Guests"
                required
                min={1}
                max={2000}
                value={form.guests}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    guests: event.target.value,
                  }))
                }
              />
              <Button type="submit" isLoading={pending}>
                Check availability
              </Button>
            </fieldset>
          </form>
          <ErrorBanner message={error} />
        </Card>
        <ErrorBanner
          title="Availability unavailable"
          message={roomError}
          onRetry={() => router.refresh()}
        />
        {!rooms && !roomError && !error && (
          <EmptyState
            title="Your dates make the difference"
            description="Choose check-in, check-out, and all guests to see full-stay prices and room availability."
          />
        )}
        {rooms?.total === 0 && (
          <EmptyState
            title="No rooms available for this entire stay"
            description="Try a different date range. A room must be available every night."
          />
        )}
        {rooms && rooms.total > 0 && !rooms.data.length && (
          <EmptyState
            title="No rooms on this page"
            action={
              <Button onClick={() => navigate({ roomPage: "1" })}>
                First page
              </Button>
            }
          />
        )}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-4">
            {rooms?.data.map((room) => (
              <Card
                key={room._id}
                className={
                  selected[room._id]
                    ? "border-primary ring-1 ring-primary/20"
                    : ""
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="flex items-center gap-2 text-lg font-semibold text-text">
                      <BedDouble className="h-5 w-5 text-primary" />
                      {room.name}
                    </h3>
                    <p className="mt-1 text-sm text-text-muted">
                      {room.roomType} ·{" "}
                      {room.bedConfiguration ||
                        `${room.numberOfBeds} ${room.numberOfBeds === 1 ? "bed" : "beds"}`}
                    </p>
                    <p className="mt-2 text-xs text-text-muted">
                      Up to {room.maxOccupancy}{" "}
                      {room.maxOccupancy === 1 ? "guest" : "guests"} ·{" "}
                      {room.maxAdults ?? room.maxOccupancy}{" "}
                      {(room.maxAdults ?? room.maxOccupancy) === 1 ? "adult" : "adults"} ·{" "}
                      {room.maxChildren ?? 0}{" "}
                      {(room.maxChildren ?? 0) === 1 ? "child" : "children"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-text">
                      {money(room.totalStayPrice, room.currency)}
                    </p>
                    <p className="text-xs text-text-muted">
                      {room.nights} {room.nights === 1 ? "night" : "nights"} ·{" "}
                      {money(room.averagePricePerNight, room.currency)}{" "}
                      avg/night
                    </p>
                  </div>
                </div>
                {room.description && (
                  <p className="mt-3 text-sm text-text-muted">
                    {room.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {room.amenities.map((amenity) => (
                    <Badge key={amenity}>{amenity}</Badge>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="text-xs text-success">
                    Available throughout your stay
                  </span>
                  <Button
                    variant={selected[room._id] ? "outline" : "primary"}
                    aria-pressed={Boolean(selected[room._id])}
                    onClick={() => toggle(room)}
                    disabled={pending}
                  >
                    {selected[room._id] ? "Remove room" : "Select room"}
                  </Button>
                </div>
              </Card>
            ))}
            {rooms && (
              <Pagination
                page={rooms.page}
                totalPages={rooms.totalPages}
                total={rooms.total}
                onPageChange={(page) => navigate({ roomPage: String(page) })}
              />
            )}
          </div>
          {rooms && rooms.total > 0 && (
            <Card className="space-y-4 lg:sticky lg:top-24">
              <h3 className="font-bold text-text">Your room selection</h3>
              <p className="text-xs text-text-muted">
                {stay.checkIn} → {stay.checkOut} · {stay.guests} guests. Select
                each room once; final inventory and prices are rechecked at
                checkout.
              </p>
              {!values.length && (
                <p className="text-sm text-text-muted">
                  Select one or more rooms, then allocate your guests.
                </p>
              )}
              {values.map((item) => (
                <div
                  key={item.room._id}
                  className="space-y-3 rounded-lg border border-border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-text">
                      {item.room.name}
                    </h4>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${item.room.name}`}
                      onClick={() => toggle(item.room)}
                    >
                      ×
                    </Button>
                  </div>
                  <Input
                    label={`Adults · ${item.room.name}`}
                    type="number"
                    min={0}
                    max={item.room.maxAdults ?? item.room.maxOccupancy}
                    value={item.adults}
                    onChange={(event) =>
                      setSelected({
                        ...selected,
                        [item.room._id]: {
                          ...item,
                          adults: event.target.value,
                        },
                      })
                    }
                  />
                  <Input
                    label={`Child ages · ${item.room.name}`}
                    placeholder="e.g. 4, 9"
                    hint={
                      hotel.policies.childrenAllowed
                        ? "Ages 0–17, comma separated. Leave blank for no children."
                        : "Children are not allowed at this hotel."
                    }
                    disabled={!hotel.policies.childrenAllowed}
                    value={item.children}
                    onChange={(event) =>
                      setSelected({
                        ...selected,
                        [item.room._id]: {
                          ...item,
                          children: event.target.value,
                        },
                      })
                    }
                  />
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-4 text-sm text-text">
                <span>Stay total</span>
                <strong>{money(total, hotel.baseCurrency)}</strong>
              </div>
              <ErrorBanner message={reserveError} />
              <Button
                fullWidth
                variant="accent"
                onClick={reserve}
                disabled={!values.length || pending}
              >
                Reserve selected rooms <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>
          )}
        </div>
      </section>
      {calendarError && <Alert variant="warning">{calendarError}</Alert>}
      {calendar && calendar.rooms.length > 0 && (
        <Card className="min-w-0">
          <h2 className="mb-2 text-xl font-bold text-text">
            Nightly availability
          </h2>
          <p className="mb-4 text-xs text-text-muted">
            UTC calendar dates; check-out is excluded. Scroll horizontally to
            see every night.
          </p>
          <div className="max-w-full overflow-auto">
            <table className="w-full whitespace-nowrap text-left text-xs">
              <thead>
                <tr>
                  <th className="p-3 text-text">Room</th>
                  {calendar.rooms[0].dates.map((date) => (
                    <th key={date.date} className="p-3 text-text-muted">
                      {dateLabel(date.date)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {calendar.rooms.map((room) => (
                  <tr key={room.roomId} className="border-t border-border">
                    <th className="p-3 font-medium text-text">{room.name}</th>
                    {room.dates.map((date) => (
                      <td key={date.date} className="p-3">
                        <Badge
                          variant={
                            date.status === "Available"
                              ? "success"
                              : date.status === "Blocked"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {date.status === "Available"
                            ? `${date.availableUnits} available`
                            : date.status}
                        </Badge>
                        <p className="mt-1 text-text-muted">
                          {money(date.pricePerNight, date.currency)}
                        </p>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Card>
        <h2 className="text-xl font-bold text-text">Hotel policies</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-text-muted">Check-in / check-out</dt>
            <dd className="mt-1 font-semibold text-text">
              {hotel.policies.checkInTime} / {hotel.policies.checkOutTime}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">House rules</dt>
            <dd className="mt-1 text-text">
              Children{" "}
              {hotel.policies.childrenAllowed ? "welcome" : "not allowed"} ·
              Pets {hotel.policies.petsAllowed ? "welcome" : "not allowed"} ·{" "}
              {hotel.policies.smokingAllowed ? "Smoking allowed" : "No smoking"}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Cancellation</dt>
            <dd className="mt-1 text-text">
              {!hotel.policies.allowCancellation
                ? "Cancellation not allowed."
                : hotel.policies.cancellationTiers?.length
                  ? [...hotel.policies.cancellationTiers]
                      .sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn)
                      .map((tier) => (
                        <p key={tier.daysBeforeCheckIn}>
                          {tier.refundPercentage}% refund at least{" "}
                          {tier.daysBeforeCheckIn} days before check-in
                        </p>
                      ))
                  : "Contact the hotel for cancellation terms."}
            </dd>
          </div>
        </dl>
        {hotel.policies.termsText && (
          <p className="mt-4 whitespace-pre-line text-sm text-text-muted">
            {hotel.policies.termsText}
          </p>
        )}
      </Card>
      <section className="space-y-4" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="text-2xl font-bold text-text">
          Guest reviews
        </h2>
        <ErrorBanner message={reviewError} onRetry={() => router.refresh()} />
        {reviews && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="primary">
                {reviews.reviewCount
                  ? `${reviews.averageRating.toFixed(1)} / 5`
                  : "No ratings yet"}
              </Badge>
              <span className="text-sm text-text-muted">
                {reviews.reviewCount} reviews
              </span>
              {[5, 4, 3, 2, 1].map((rating) => (
                <span key={rating} className="text-xs text-text-muted">
                  {rating}★: {reviews.ratingBreakdown[String(rating)] ?? 0}
                </span>
              ))}
            </div>
            {!reviews.data.length && (
              <EmptyState
                title="No reviews on this page"
                description="Reviews appear after completed stays. Use your booking details to write or manage your review."
              />
            )}
            {reviews.data.map((review) => (
              <Card key={review._id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-semibold text-text">
                    {review.authorName}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="accent">{review.rating} / 5</Badge>
                    <ReportContentSlot
                      targetType={ReportTargetType.REVIEW}
                      targetId={review._id}
                      label="Report"
                      targetTitle={review.title || hotel.name}
                    />
                  </div>
                </div>
                <p className="mt-1 text-xs text-text-muted">
                  {new Date(review.createdAt).toLocaleDateString("en", {
                    timeZone: "UTC",
                  })}
                </p>
                {review.title && (
                  <h3 className="mt-3 font-semibold text-text">
                    {review.title}
                  </h3>
                )}
                {review.comment && (
                  <p className="mt-2 whitespace-pre-line text-sm text-text-muted">
                    {review.comment}
                  </p>
                )}
                {review.moderatorReply && (
                  <blockquote className="mt-4 rounded-lg border-l-2 border-primary bg-primary-soft p-4 text-sm text-text">
                    <strong className="block text-xs text-primary">
                      Response from the hotel
                    </strong>
                    <p className="mt-2 whitespace-pre-line">
                      {review.moderatorReply.replyText}
                    </p>
                  </blockquote>
                )}
              </Card>
            ))}
            <Pagination
              page={reviews.page}
              totalPages={reviews.totalPages}
              total={reviews.total}
              onPageChange={(page) => navigate({ reviewPage: String(page) })}
            />
          </>
        )}
        <p className="text-sm text-text-muted">
          Stayed here? Open your completed reservation in{" "}
          <Link
            className="font-medium text-primary hover:underline"
            href="/bookings/hotels"
          >
            My hotel bookings
          </Link>{" "}
          to write or manage a review.
        </p>
      </section>
    </div>
  );
}
