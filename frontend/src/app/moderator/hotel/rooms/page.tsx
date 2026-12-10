import type { Metadata } from "next";
import { Alert } from "@/components/ui";
import { RoomManagementWorkspace } from "@/components/moderator/hotel/rooms/RoomManagementWorkspace";
import { getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import { assignedRoomHotel } from "@/lib/api/hotel-room-management-server";
import type { ManagedRoom } from "@/lib/api/hotel-room-management";
import type { PaginatedResponse } from "@/types/api";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel rooms | Passportly" };
export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const query = await searchParams;
  const page =
    /^\d+$/.test(query.page ?? "") &&
    Number(query.page) >= 1 &&
    Number(query.page) <= 1000000
      ? Number(query.page)
      : 1;
  const scope = await assignedRoomHotel(`/moderator/hotel/rooms?page=${page}`);
  if (!scope.hotelId)
    return (
      <Alert variant="warning" title="Hotel workspace unavailable">
        {scope.error}
      </Alert>
    );
  let data: PaginatedResponse<ManagedRoom> | null = null;
  let error: string | null = null;
  try {
    data = await serverApiFetch<PaginatedResponse<ManagedRoom>>(
      `/hotels/${scope.hotelId}/rooms/management`,
      { withAuthCookies: true, query: { page, limit: 10 } },
    );
  } catch (err) {
    error = getErrorMessage(err, "Unable to load your rooms.");
  }
  return (
    <RoomManagementWorkspace
      hotelId={scope.hotelId}
      data={data}
      error={error}
    />
  );
}
