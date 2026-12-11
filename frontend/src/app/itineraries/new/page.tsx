import { RequireAuth } from "@/components/auth/RequireAuth";
import { Card } from "@/components/ui";
import { ItineraryMetadataForm } from "@/components/itineraries/management/ItineraryMetadataForm";
import { Role } from "@/types/enums";
import Link from "next/link";
export const dynamic = "force-dynamic";
export const metadata = { title: "Plan a new trip" };
export default function NewItineraryPage() {
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link href="/itineraries" className="text-primary underline">
          ← My itineraries
        </Link>
        <h1 className="text-3xl font-bold text-text">
          Where will you go next?
        </h1>
        <p className="text-text-muted">
          Start with the basics. Add cities and fill each day with things you
          love.
        </p>
        <Card>
          <ItineraryMetadataForm />
        </Card>
      </div>
    </RequireAuth>
  );
}
