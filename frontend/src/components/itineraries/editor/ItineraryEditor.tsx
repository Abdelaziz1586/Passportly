"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Modal,
  PageLoading,
} from "@/components/ui";
import { getErrorMessage, resolveAssetUrl } from "@/lib/api/client";
import {
  itineraryEditorApi as api,
  type EditorActivity,
  type EditorDay,
  type EditorItinerary,
} from "@/lib/api/itinerary-editor";
import { DayForm } from "./DayForm";
import { ActivityForm } from "./ActivityForm";

type EditorModal =
  | { kind: "day"; day?: EditorDay }
  | { kind: "activity"; day: EditorDay; activity?: EditorActivity };
type DeleteAction = {
  label: string;
  description: string;
  run: () => Promise<unknown>;
};
export function ItineraryEditor({
  id,
  initial,
  initialError,
}: {
  id: string;
  initial: EditorItinerary | null;
  initialError: string;
}) {
  const [plan, setPlan] = useState(initial);
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<EditorModal | null>(null);
  const [deleting, setDeleting] = useState<DeleteAction | null>(null);
  useEffect(() => {
    setPlan(initial);
    setError(initialError);
  }, [initial, initialError]);
  async function reload() {
    setBusy(true);
    setError("");
    try {
      setPlan(await api.get(id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function mutate(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
      setModal(null);
      setDeleting(null);
      setPlan(await api.get(id));
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }
  async function upload(activity: EditorActivity, file?: File) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/gif", "image/webp"].includes(
        file.type,
      ) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Choose a JPEG, PNG, GIF or WebP image up to 5 MB.");
      return;
    }
    await mutate(() => api.uploadImage(activity._id, file));
  }
  function move(dayId: string, offset: number) {
    if (!plan) return;
    const ids = plan.days.map((day) => day._id);
    const index = ids.indexOf(dayId);
    const target = index + offset;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void mutate(() => api.reorder(id, ids));
  }
  if (!plan)
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={error || "This itinerary could not be loaded."}
          onRetry={() => void reload()}
        />
        {busy && <PageLoading />}
      </div>
    );
  return (
    <div className="space-y-7">
      <header className="space-y-3">
        <Link className="text-primary underline" href="/itineraries">
          ← My itineraries
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="info">
              {plan.visibility} · {plan.days.length} days
            </Badge>
            <h1 className="mt-3 text-3xl font-bold text-text">{plan.title}</h1>
          </div>
          <Button onClick={() => setModal({ kind: "day" })} disabled={busy}>
            Add day
          </Button>
        </div>
        <p className="text-text-muted">{plan.description}</p>
        {plan.clonedFromItinerary && (
          <Link
            className="text-sm text-primary underline"
            href={`/itineraries/public/${plan.clonedFromItinerary}`}
          >
            Adapted from an original community plan
          </Link>
        )}
      </header>
      <nav
        aria-label="Itinerary tools"
        className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-3"
      >
        {[
          ["Day planner", `/itineraries/${id}`],
          ["Budget", `/itineraries/${id}/budget`],
          ["Hotels & flights", `/itineraries/${id}/search`],
          ["Bookings & PDF", `/itineraries/${id}/extras`],
        ].map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
          >
            {label}
          </Link>
        ))}
      </nav>
      <ErrorBanner message={error} onRetry={() => void reload()} />
      {busy && (
        <p className="text-sm text-primary" role="status">
          Saving and refreshing the plan...
        </p>
      )}
      {!plan.days.length && (
        <EmptyState
          title="A blank page for your next adventure"
          description="Add a day and choose its city to begin."
          action={
            <Button onClick={() => setModal({ kind: "day" })}>
              Add the first day
            </Button>
          }
        />
      )}
      {plan.days.map((day, index) => (
        <Card key={day._id} className="space-y-5">
          <header className="flex flex-wrap justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">
                Day {day.dayNumber} · {day.date.slice(0, 10)}
              </p>
              <h2 className="text-xl font-semibold text-text">
                {day.title || day.cityName || "A new day"}
              </h2>
              <p className="text-sm text-text-muted">
                {day.cityName || "No city selected"}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-text-muted">
                {day.notes}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busy || index === 0}
                aria-label={`Move day ${day.dayNumber} earlier`}
                onClick={() => move(day._id, -1)}
              >
                ↑
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy || index === plan.days.length - 1}
                aria-label={`Move day ${day.dayNumber} later`}
                onClick={() => move(day._id, 1)}
              >
                ↓
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setModal({ kind: "day", day })}
              >
                Edit day
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                className="text-danger"
                onClick={() =>
                  setDeleting({
                    label: `Delete day ${day.dayNumber}?`,
                    description:
                      "This permanently deletes its activities and budget entries. Remaining days will be renumbered and their dates recalculated.",
                    run: () => api.deleteDay(id, day._id),
                  })
                }
              >
                Delete day
              </Button>
            </div>
          </header>
          {day.activities.length === 0 && (
            <p className="text-sm text-text-subtle">
              No activities yet. Leave room to wander, or add your first stop.
            </p>
          )}
          {day.activities.map((activity) => (
            <article
              key={activity._id}
              className="space-y-3 border-t border-border pt-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-primary">
                    {activity.startTime || "Flexible time"}
                    {activity.endTime ? ` – ${activity.endTime}` : ""}
                  </p>
                  <h3 className="font-semibold text-text">{activity.title}</h3>
                  <p className="text-sm text-text-muted">
                    {activity.category}
                    {activity.locationName ? ` · ${activity.locationName}` : ""}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-text-muted">
                    {activity.description}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      setModal({ kind: "activity", day, activity })
                    }
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger"
                    disabled={busy}
                    onClick={() =>
                      setDeleting({
                        label: "Delete this activity?",
                        description: `Permanently remove “${activity.title}” from this day.`,
                        run: () => api.deleteActivity(activity._id),
                      })
                    }
                  >
                    Delete
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {activity.images.map((image) => (
                  <figure key={image._id} className="space-y-2">
                    <Image
                      src={resolveAssetUrl(image.url) || image.url}
                      alt={activity.title}
                      width={200}
                      height={140}
                      unoptimized
                      className="rounded-lg object-cover"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger"
                      disabled={busy}
                      onClick={() =>
                        setDeleting({
                          label: "Remove this image?",
                          description:
                            "This image will be permanently removed from the activity.",
                          run: () => api.deleteImage(activity._id, image._id),
                        })
                      }
                    >
                      Remove image
                    </Button>
                  </figure>
                ))}
              </div>
              <label className="block text-sm font-medium text-text">
                Add an image{" "}
                <span className="text-xs text-text-subtle">
                  JPEG, PNG, GIF or WebP · up to 5 MB
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="mt-2 block w-full text-sm text-text-muted"
                  disabled={busy}
                  onChange={(event) => {
                    void upload(activity, event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
            </article>
          ))}
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setModal({ kind: "activity", day })}
          >
            Add activity
          </Button>
        </Card>
      ))}
      <Modal
        open={Boolean(modal)}
        onClose={() => !busy && setModal(null)}
        title={modal?.kind === "day" ? "Plan a day" : "Plan an activity"}
      >
        <ErrorBanner message={error} />
        {modal?.kind === "day" && (
          <DayForm
            day={modal.day}
            busy={busy}
            onSave={(body) =>
              mutate(() =>
                modal.day
                  ? api.updateDay(id, modal.day._id, body)
                  : api.addDay(id, body),
              )
            }
          />
        )}
        {modal?.kind === "activity" && (
          <ActivityForm
            day={modal.day}
            activity={modal.activity}
            busy={busy}
            onSave={(body) =>
              mutate(() =>
                modal.activity
                  ? api.updateActivity(modal.activity._id, body)
                  : api.addActivity(id, modal.day._id, body),
              )
            }
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => !busy && setDeleting(null)}
        onConfirm={() => (deleting ? mutate(deleting.run) : undefined)}
        title={deleting?.label || "Confirm deletion"}
        description={deleting?.description || ""}
        isLoading={busy}
      />
    </div>
  );
}
