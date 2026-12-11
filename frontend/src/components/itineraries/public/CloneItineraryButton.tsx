"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button, ErrorBanner } from "@/components/ui";
import { Role } from "@/types/enums";
import { clonePublicItinerary } from "@/lib/api/itineraries";
import { getErrorMessage } from "@/lib/api/client";

export function CloneItineraryButton({ id }: { id: string }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function clone() {
    if (!user) {
      router.push(
        `/login?redirect=${encodeURIComponent(`/itineraries/public/${id}`)}`,
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const copy = await clonePublicItinerary(id);
      router.push(`/itineraries/${encodeURIComponent(copy._id)}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <Button
        onClick={() => void clone()}
        isLoading={busy || isLoading}
        disabled={Boolean(user && user.role !== Role.REGISTERED_USER)}
      >
        Make a private copy
      </Button>
      <p className="text-sm text-text-muted">
        Copy this plan to your itineraries and make it your own. Bookings are
        not copied.
      </p>
      {user && user.role !== Role.REGISTERED_USER && (
        <p className="text-sm text-text-muted">
          A traveler account is required to clone a plan.
        </p>
      )}
      <ErrorBanner message={error} />
    </div>
  );
}
