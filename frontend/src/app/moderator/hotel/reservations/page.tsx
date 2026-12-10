import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReservationManagementTable } from "@/components/moderator/hotel/reservations/ReservationManagementTable";
import { Alert, ErrorBanner } from "@/components/ui";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import {
  readReservationFilters,
  reservationFilterError,
  reservationApiQuery,
  reservationHref,
  type ReservationParams,
  type HotelReservationPage,
} from "@/lib/api/hotel-reservations";
import type { AuthMeResponse } from "@/types/auth";
import { Role } from "@/types/enums";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel reservations | Passportly" };
export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<ReservationParams>;
}) {
  const filters = readReservationFilters(await searchParams);
  let user: AuthMeResponse;
  try {
    user = await serverApiFetch<AuthMeResponse>("/auth/me", {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401)
      redirect(
        `/login?redirect=${encodeURIComponent(reservationHref(filters))}`,
      );
    return (
      <ErrorBanner
        message={getErrorMessage(error, "Unable to verify your session.")}
      />
    );
  }
  if (user.role !== Role.HOTEL_MODERATOR)
    return (
      <Alert variant="danger" title="Hotel moderator access required">
        Sign in with the hotel moderator assigned to this provider.
      </Alert>
    );
  if (
    user.assignedProviderType !== "hotel" ||
    !user.assignedProviderId ||
    !/^[a-f\d]{24}$/i.test(user.assignedProviderId)
  )
    return (
      <Alert variant="warning" title="No hotel assigned">
        Ask an administrator to assign your hotel.
      </Alert>
    );
  let error = reservationFilterError(filters);
  let data: HotelReservationPage | null = null;
  if (!error)
    try {
      data = await serverApiFetch<HotelReservationPage>(
        `/hotels/${user.assignedProviderId}/reservations`,
        { withAuthCookies: true, query: reservationApiQuery(filters) },
      );
    } catch (err) {
      error = getErrorMessage(err, "Unable to load hotel reservations.");
    }
  return (
    <ReservationManagementTable
      key={JSON.stringify(filters)}
      filters={filters}
      data={data}
      error={error}
    />
  );
}
