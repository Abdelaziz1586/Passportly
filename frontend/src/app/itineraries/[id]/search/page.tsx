import { notFound } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ItinerarySearchPanel } from "@/components/itineraries/search/ItinerarySearchPanel";
import { ErrorBanner } from "@/components/ui";
import { serverApiFetch } from "@/lib/api/server";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import type { SearchPlan } from "@/lib/api/itinerary-search";
import { Role } from "@/types/enums";
export const dynamic = "force-dynamic";
export const metadata = { title: "Find hotels and flights for your itinerary" };
export default async function ItinerarySearchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  let plan: SearchPlan | null = null;
  let error = "";
  try {
    plan = await serverApiFetch<SearchPlan>(`/itineraries/${id}`, {
      withAuthCookies: true,
    });
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    error = getErrorMessage(err);
  }
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      {plan ? (
        <ItinerarySearchPanel plan={plan} />
      ) : (
        <ErrorBanner message={error} />
      )}
    </RequireAuth>
  );
}
