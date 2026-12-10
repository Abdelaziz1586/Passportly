import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HotelDetailView } from "@/components/hotels/details/HotelDetailView";
import { ErrorBanner } from "@/components/ui";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import {
  validateDetailStay,
  type AvailableHotelRoom,
  type DetailStay,
  type HotelCalendar,
  type HotelDetail,
  type HotelReviewPage,
} from "@/lib/api/hotel-details";
import type { PaginatedResponse } from "@/types/api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel details | Passportly" };
type Params = Record<string, string | string[] | undefined>;
const first = (value: Params[string]) =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
const pageNumber = (value: Params[string]) =>
  /^\d+$/.test(first(value)) &&
  Number(first(value)) >= 1 &&
  Number(first(value)) <= 1000000
    ? Number(first(value))
    : 1;

export default async function HotelPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Params>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const query = await searchParams;
  const stay: DetailStay = {
    checkIn: first(query.checkIn),
    checkOut: first(query.checkOut),
    guests: first(query.guests) || "2",
    roomPage: pageNumber(query.roomPage),
    reviewPage: pageNumber(query.reviewPage),
  };
  let hotel: HotelDetail;
  try {
    hotel = await serverApiFetch<HotelDetail>(`/hotels/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) notFound();
    return (
      <ErrorBanner
        title="Hotel unavailable"
        message={getErrorMessage(
          error,
          "Unable to load this hotel. Please try again.",
        )}
      />
    );
  }
  const stayError =
    stay.checkIn || stay.checkOut ? validateDetailStay(stay) : null;
  const hasStay = Boolean(stay.checkIn && stay.checkOut && !stayError);
  const [reviews, rooms, calendar] = await Promise.allSettled([
    serverApiFetch<HotelReviewPage>(`/hotels/${id}/reviews`, {
      query: { page: stay.reviewPage, limit: 5 },
    }),
    hasStay
      ? serverApiFetch<PaginatedResponse<AvailableHotelRoom>>(
          `/hotels/${id}/rooms/available`,
          {
            query: {
              checkInDate: stay.checkIn,
              checkOutDate: stay.checkOut,
              guestCount: Number(stay.guests),
              page: stay.roomPage,
              limit: 10,
            },
          },
        )
      : Promise.resolve(null),
    hasStay
      ? serverApiFetch<HotelCalendar>(`/hotels/${id}/availability`, {
          query: { startDate: stay.checkIn, endDate: stay.checkOut },
        })
      : Promise.resolve(null),
  ]);
  return (
    <HotelDetailView
      key={`${stay.checkIn}:${stay.checkOut}:${stay.guests}`}
      hotel={hotel}
      stay={stay}
      initialError={stayError}
      reviews={reviews.status === "fulfilled" ? reviews.value : null}
      reviewError={
        reviews.status === "rejected"
          ? getErrorMessage(reviews.reason, "Unable to load reviews.")
          : null
      }
      rooms={rooms.status === "fulfilled" ? rooms.value : null}
      roomError={
        rooms.status === "rejected"
          ? getErrorMessage(rooms.reason, "Unable to check room availability.")
          : null
      }
      calendar={calendar.status === "fulfilled" ? calendar.value : null}
      calendarError={
        calendar.status === "rejected"
          ? getErrorMessage(calendar.reason, "Unable to load the calendar.")
          : null
      }
    />
  );
}
