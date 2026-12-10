import type { Metadata } from "next";
import { Alert } from "@/components/ui";
import { AvailabilityWorkspace } from "@/components/moderator/hotel/availability/AvailabilityWorkspace";
import { getErrorMessage } from "@/lib/api/client";
import { serverApiFetch } from "@/lib/api/server";
import { assignedRoomHotel } from "@/lib/api/hotel-room-management-server";
import {
  managementRangeError,
  type ManagedCalendar,
} from "@/lib/api/hotel-room-management";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hotel availability | Passportly" };
type Params = Record<string, string | string[] | undefined>;
const first = (value: Params[string]) =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
export default async function AvailabilityPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const now = new Date();
  const start =
    first(params.startDate) ||
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
      .toISOString()
      .slice(0, 10);
  const end =
    first(params.endDate) ||
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
      .toISOString()
      .slice(0, 10);
  const scope = await assignedRoomHotel(
    `/moderator/hotel/availability?${new URLSearchParams({ startDate: start, endDate: end, roomId: first(params.roomId) })}`,
  );
  if (!scope.hotelId)
    return (
      <Alert variant="warning" title="Hotel workspace unavailable">
        {scope.error}
      </Alert>
    );
  let error = managementRangeError(start, end);
  let calendar: ManagedCalendar | null = null;
  if (!error)
    try {
      calendar = await serverApiFetch<ManagedCalendar>(
        `/hotels/${scope.hotelId}/availability/management`,
        { withAuthCookies: true, query: { startDate: start, endDate: end } },
      );
    } catch (err) {
      error = getErrorMessage(err, "Unable to load the management calendar.");
    }
  return (
    <AvailabilityWorkspace
      key={`${start}:${end}`}
      hotelId={scope.hotelId}
      start={start}
      end={end}
      initialRoomId={first(params.roomId)}
      calendar={calendar}
      error={error}
    />
  );
}
