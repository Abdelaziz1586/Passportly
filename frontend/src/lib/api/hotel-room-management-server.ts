import "server-only";
import { redirect } from "next/navigation";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import type { AuthMeResponse } from "@/types/auth";
import { Role } from "@/types/enums";
export async function assignedRoomHotel(
  path: string,
): Promise<{ hotelId: string | null; error: string | null }> {
  let user: AuthMeResponse;
  try {
    user = await serverApiFetch<AuthMeResponse>("/auth/me", {
      withAuthCookies: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 401)
      redirect(`/login?redirect=${encodeURIComponent(path)}`);
    return {
      hotelId: null,
      error: getErrorMessage(error, "Unable to verify your session."),
    };
  }
  if (user.role !== Role.HOTEL_MODERATOR)
    return { hotelId: null, error: "Hotel moderator access required." };
  if (
    user.assignedProviderType !== "hotel" ||
    !user.assignedProviderId ||
    !/^[a-f\d]{24}$/i.test(user.assignedProviderId)
  )
    return {
      hotelId: null,
      error: "No hotel assigned. Ask an administrator to assign your hotel.",
    };
  return { hotelId: user.assignedProviderId, error: null };
}
