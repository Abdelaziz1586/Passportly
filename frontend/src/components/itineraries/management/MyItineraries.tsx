"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Modal,
  Pagination,
} from "@/components/ui";
import {
  itineraryManagementApi,
  type ManagedItinerary,
  type MyItinerariesResult,
} from "@/lib/api/itinerary-management";
import { getErrorMessage } from "@/lib/api/client";
import { ItineraryVisibility } from "@/types/enums";
import { ItineraryMetadataForm } from "./ItineraryMetadataForm";

export function MyItineraries({
  result,
  initialError,
}: {
  result: MyItinerariesResult | null;
  initialError: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [editing, setEditing] = useState<ManagedItinerary | null>(null);
  const [deleting, setDeleting] = useState<ManagedItinerary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError("");
    try {
      await itineraryManagementApi.remove(deleting._id);
      setDeleting(null);
      router.refresh();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-5">
      <ErrorBanner
        message={initialError || error}
        onRetry={() => router.refresh()}
      />
      {result &&
        (!result.items.length ? (
          <EmptyState
            title="Make room for your next adventure"
            description="Create your first itinerary or adjust your filters."
            action={
              <Link href="/itineraries/new" className="text-primary underline">
                Plan a trip
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((plan) => (
              <Card key={plan._id} className="flex flex-col gap-3">
                <Badge
                  className="self-start"
                  variant={
                    plan.visibility === ItineraryVisibility.PUBLIC
                      ? "success"
                      : "info"
                  }
                >
                  {plan.visibility === ItineraryVisibility.PUBLIC
                    ? "Public"
                    : "Private"}
                </Badge>
                <h2 className="text-xl font-semibold text-text">
                  <Link
                    href={`/itineraries/${plan._id}`}
                    className="hover:text-primary"
                  >
                    {plan.title}
                  </Link>
                </h2>
                <p className="line-clamp-3 text-sm text-text-muted">
                  {plan.description}
                </p>
                <p className="text-sm text-text-subtle">
                  {plan.startDate.slice(0, 10)} · {plan.days.length} days ·{" "}
                  {plan.displayCurrency}
                </p>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link
                    href={`/itineraries/${plan._id}`}
                    className="inline-flex items-center text-sm font-semibold text-primary underline"
                  >
                    Open plan
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(plan)}
                  >
                    Settings & privacy
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    onClick={() => {
                      setError("");
                      setDeleting(plan);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ))}
      {result && (
        <Pagination
          {...result.pagination}
          onPageChange={(page) => {
            const query = new URLSearchParams(params.toString());
            query.set("page", String(page));
            router.push(`/itineraries?${query}`);
          }}
        />
      )}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Itinerary settings"
      >
        {editing && (
          <ItineraryMetadataForm
            key={editing._id}
            itinerary={editing}
            onSaved={() => setEditing(null)}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => !busy && setDeleting(null)}
        onConfirm={remove}
        title="Delete this itinerary?"
        description={`“${deleting?.title || "This itinerary"}” and its days, activities and costs will be permanently deleted.`}
        confirmLabel="Delete itinerary"
        isLoading={busy}
      />
    </div>
  );
}
