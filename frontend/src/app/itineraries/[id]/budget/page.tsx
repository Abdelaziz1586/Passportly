import { notFound } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { BudgetPanel } from "@/components/itineraries/budget/BudgetPanel";
import { ErrorBanner } from "@/components/ui";
import { serverApiFetch } from "@/lib/api/server";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import type {
  BudgetItinerary,
  BudgetSummary,
} from "@/lib/api/itinerary-budget";
import { Role } from "@/types/enums";
export const dynamic = "force-dynamic";
export const metadata = { title: "Itinerary budget" };
export default async function BudgetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  let plan: BudgetItinerary | null = null;
  let summary: BudgetSummary | null = null;
  let error = "";
  let summaryError = "";
  try {
    plan = await serverApiFetch<BudgetItinerary>(`/itineraries/${id}`, {
      withAuthCookies: true,
    });
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    error = getErrorMessage(err);
  }
  if (plan) {
    try {
      summary = await serverApiFetch<BudgetSummary>(
        `/itineraries/${id}/budget-summary`,
        { withAuthCookies: true },
      );
    } catch (err) {
      summaryError =
        err instanceof ApiError && err.statusCode === 503
          ? "Currency conversion is temporarily unavailable. Your original costs remain saved."
          : getErrorMessage(err);
    }
  }
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      {plan ? (
        <BudgetPanel
          id={id}
          initial={plan}
          initialSummary={summary}
          initialError={summaryError}
        />
      ) : (
        <ErrorBanner message={error} />
      )}
    </RequireAuth>
  );
}
