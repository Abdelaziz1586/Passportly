import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HotelProfileEditor } from "@/components/moderator/hotel/profile/HotelProfileEditor";
import { Alert, ErrorBanner } from "@/components/ui";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import type { ManagedHotelProfile } from "@/lib/api/hotel-profile";
import type { AuthMeResponse } from "@/types/auth";
import { Role } from "@/types/enums";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Hotel profile & policies | Passportly",
};
export default async function HotelProfilePage() {
  let user: AuthMeResponse;
  try {
    user = await serverApiFetch<AuthMeResponse>("/auth/me", {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401)
      redirect("/login?redirect=%2Fmoderator%2Fhotel");
    return (
      <ErrorBanner
        message={getErrorMessage(error, "Unable to verify your session.")}
      />
    );
  }
  if (user.role !== Role.HOTEL_MODERATOR)
    return (
      <Alert variant="danger" title="Hotel moderator access required">
        Use your assigned hotel moderator account to manage this hotel.
      </Alert>
    );
  if (
    user.assignedProviderType !== "hotel" ||
    !user.assignedProviderId ||
    !/^[a-f\d]{24}$/i.test(user.assignedProviderId)
  )
    return (
      <Alert variant="warning" title="No hotel assigned">
        Ask an administrator to assign your hotel before using this workspace.
      </Alert>
    );
  let hotel: ManagedHotelProfile;
  try {
    hotel = await serverApiFetch<ManagedHotelProfile>(
      `/hotels/${user.assignedProviderId}`,
      { withAuthCookies: true },
    );
  } catch (error) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          title="Hotel unavailable"
          message={getErrorMessage(
            error,
            "Unable to load your assigned hotel. It may have been deactivated; contact an administrator.",
          )}
        />
        <Link href="/moderator/hotel" className="text-primary hover:underline">
          Retry
        </Link>
      </div>
    );
  }
  return <HotelProfileEditor initialHotel={hotel} />;
}
