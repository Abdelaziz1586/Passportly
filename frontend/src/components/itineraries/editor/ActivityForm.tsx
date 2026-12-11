"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Input, Select, Textarea, ErrorBanner } from "@/components/ui";
import { referenceApi } from "@/lib/api/reference";
import { getErrorMessage } from "@/lib/api/client";
import type { AttractionItem } from "@/types/reference";
import type {
  ActivityInput,
  EditorActivity,
  EditorDay,
} from "@/lib/api/itinerary-editor";

export function ActivityForm({
  activity,
  day,
  busy,
  onSave,
}: {
  activity?: EditorActivity;
  day: EditorDay;
  busy: boolean;
  onSave: (body: ActivityInput) => Promise<void>;
}) {
  const [attractions, setAttractions] = useState<AttractionItem[]>([]);
  const [error, setError] = useState("");
  const [referenceError, setReferenceError] = useState("");
  useEffect(() => {
    if (!day.city) return;
    let active = true;
    referenceApi
      .getAttractions({ cityId: day.city, limit: 100 })
      .then((result) => {
        if (active) setAttractions(result.data);
      })
      .catch((err: unknown) => {
        if (active) setReferenceError(getErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [day.city]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) || "").trim();
    const startTime = text("startTime");
    const endTime = text("endTime");
    if (startTime && endTime && endTime < startTime) {
      setError("End time must be after start time.");
      return;
    }
    if (
      (activity?.startTime && !startTime) ||
      (activity?.endTime && !endTime)
    ) {
      setError(
        "Existing activity times can be changed, but cannot currently be cleared.",
      );
      return;
    }
    setError("");
    void onSave({
      title: text("title"),
      description: text("description"),
      category: text("category"),
      locationName: text("locationName"),
      orderIndex: Number(text("orderIndex")),
      ...(startTime ? { startTime } : {}),
      ...(endTime ? { endTime } : {}),
      ...(text("attractionId") ? { attractionId: text("attractionId") } : {}),
    });
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBanner message={error} />
      <ErrorBanner
        message={referenceError}
        title="Attraction suggestions unavailable"
      />
      <Input
        label="Activity title"
        name="title"
        required
        defaultValue={activity?.title}
      />
      <Textarea
        label="Description"
        name="description"
        defaultValue={activity?.description}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Category"
          name="category"
          defaultValue={activity?.category}
        />
        <Input
          label="Location"
          name="locationName"
          defaultValue={activity?.locationName}
        />
        <Input
          label="Start time"
          type="time"
          name="startTime"
          defaultValue={activity?.startTime}
        />
        <Input
          label="End time"
          type="time"
          name="endTime"
          defaultValue={activity?.endTime}
        />
      </div>
      <Select
        label="Attraction (optional)"
        name="attractionId"
        defaultValue={activity?.attraction || ""}
      >
        <option value="">
          {activity?.attraction
            ? "Keep current attraction"
            : "A custom activity"}
        </option>
        {attractions.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </Select>
      <Input
        label="Activity order"
        name="orderIndex"
        type="number"
        min="0"
        step="1"
        required
        defaultValue={activity?.orderIndex ?? day.activities.length}
      />
      <Button type="submit" isLoading={busy}>
        Save activity
      </Button>
    </form>
  );
}
