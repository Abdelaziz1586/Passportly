import { notFound } from "next/navigation";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ItineraryEditor } from "@/components/itineraries/editor/ItineraryEditor";
import { serverApiFetch } from "@/lib/api/server";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import type { EditorItinerary } from "@/lib/api/itinerary-editor";
import { Role } from "@/types/enums";
export const dynamic = "force-dynamic";
export const metadata = { title: "Itinerary day planner" };
export default async function ItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  let initial: EditorItinerary | null = null;
  let initialError = "";
  try {
    initial = await serverApiFetch<EditorItinerary>(`/itineraries/${id}`, {
      withAuthCookies: true,
    });
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 404) notFound();
    initialError = getErrorMessage(err);
  }
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <ItineraryEditor id={id} initial={initial} initialError={initialError} />
    </RequireAuth>
  );
}
