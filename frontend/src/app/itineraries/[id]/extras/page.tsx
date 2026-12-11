import { notFound } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ItineraryExtrasPanel } from "@/components/itineraries/extras/ItineraryExtrasPanel";
import { ErrorBanner } from "@/components/ui";
import { serverApiFetch } from "@/lib/api/server";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import type { ExtrasItinerary } from "@/lib/api/itinerary-extras";
import { Role } from "@/types/enums";
export const dynamic = "force-dynamic";
export const metadata = { title: "Itinerary bookings and PDF export" };
export default async function ItineraryExtrasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  let plan: ExtrasItinerary | null = null;
  let error = "";
  try {
    plan = await serverApiFetch<ExtrasItinerary>(`/itineraries/${id}`, {
      withAuthCookies: true,
    });
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    error = getErrorMessage(err);
  }
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      {plan ? (
        <ItineraryExtrasPanel initial={plan} />
      ) : (
        <ErrorBanner message={error} />
      )}
    </RequireAuth>
  );
}
