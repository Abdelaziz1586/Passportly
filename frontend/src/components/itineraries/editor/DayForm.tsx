"use client";
import { useState, type FormEvent } from "react";
import { Button, Input, Textarea } from "@/components/ui";
import { useCitySearch } from "@/hooks/useReferenceData";
import type { DayInput, EditorDay } from "@/lib/api/itinerary-editor";

export function DayForm({
  day,
  busy,
  onSave,
}: {
  day?: EditorDay;
  busy: boolean;
  onSave: (body: DayInput) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState({
    id: day?.city || "",
    name: day?.cityName || "",
  });
  const { cities, isLoading } = useCitySearch(query);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void onSave({
      title: String(data.get("title") || "").trim(),
      notes: String(data.get("notes") || "").trim(),
      ...(city.id ? { cityId: city.id, cityName: city.name } : {}),
    });
  }
  return (
    <form className="space-y-4" onSubmit={submit}>
      <Input label="Day title" name="title" defaultValue={day?.title} />
      <Input
        label="Find a city"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search seeded destinations"
        hint="Choose a reference city to enable hotel and flight suggestions."
      />
      {isLoading && (
        <p className="text-sm text-text-muted" role="status">
          Finding cities...
        </p>
      )}
      {query && !isLoading && !cities.length && (
        <p className="text-sm text-text-muted">No matching cities.</p>
      )}
      {query && (
        <ul className="max-h-48 overflow-auto rounded-lg border border-border">
          {cities.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm text-text hover:bg-primary-soft"
                onClick={() => {
                  setCity({ id: item.id, name: item.name });
                  setQuery("");
                }}
              >
                {item.name} · {item.countryCode}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-primary">
        Selected city: {city.name || "None yet (optional)"}
      </p>
      <Textarea
        label="Day notes"
        name="notes"
        rows={3}
        defaultValue={day?.notes}
      />
      <Button type="submit" isLoading={busy}>
        Save day
      </Button>
    </form>
  );
}
