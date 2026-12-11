"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Input,
  Select,
  Textarea,
  ErrorBanner,
  ConfirmDialog,
  useToast,
} from "@/components/ui";
import { referenceApi } from "@/lib/api/reference";
import type { CountryItem } from "@/types/reference";
import { getErrorMessage } from "@/lib/api/client";
import {
  itineraryManagementApi,
  type ManagedItinerary,
  type ItineraryMetadataInput,
} from "@/lib/api/itinerary-management";
import { ItineraryVisibility } from "@/types/enums";

export function ItineraryMetadataForm({
  itinerary,
  onSaved,
}: {
  itinerary?: ManagedItinerary;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [referenceError, setReferenceError] = useState("");
  const [selectedCountries, setSelectedCountries] = useState(
    itinerary?.countries || [],
  );
  useEffect(() => {
    let active = true;
    async function loadCountries() {
      try {
        const first = await referenceApi.getCountries({
          limit: 100,
          sortBy: "name",
          sortOrder: "asc",
        });
        const rest = await Promise.all(
          Array.from(
            { length: Math.max(0, first.totalPages - 1) },
            (_, index) =>
              referenceApi.getCountries({
                page: index + 2,
                limit: 100,
                sortBy: "name",
                sortOrder: "asc",
              }),
          ),
        );
        if (active)
          setCountries(
            [...first.data, ...rest.flatMap((page) => page.data)].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
          );
      } catch (err) {
        if (active) setReferenceError(getErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void loadCountries();
    return () => {
      active = false;
    };
  }, []);
  const currencies = Array.from(
    new Set(countries.map((country) => country.currencyCode).filter(Boolean)),
  ).sort();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [publish, setPublish] = useState<ItineraryMetadataInput | null>(null);
  async function save(body: ItineraryMetadataInput) {
    setBusy(true);
    setError("");
    try {
      const saved = itinerary
        ? await itineraryManagementApi.update(itinerary._id, body)
        : await itineraryManagementApi.create(body);
      toast({
        title: itinerary
          ? "Itinerary updated"
          : "Your private itinerary is ready",
        variant: "success",
      });
      setPublish(null);
      if (onSaved) {
        onSaved();
        router.refresh();
      } else router.push(`/itineraries/${encodeURIComponent(saved._id)}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setPublish(null);
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body: ItineraryMetadataInput = {
      title: String(data.get("title")).trim(),
      description: String(data.get("description") || "").trim(),
      startDate: String(data.get("startDate")),
      displayCurrency: String(data.get("displayCurrency")).trim().toUpperCase(),
      countries:
        isLoading || referenceError
          ? itinerary?.countries || []
          : selectedCountries,
      ...(itinerary
        ? {
            visibility:
              data.get("visibility") === ItineraryVisibility.PUBLIC
                ? ItineraryVisibility.PUBLIC
                : ItineraryVisibility.PRIVATE,
          }
        : {}),
    };
    if (
      itinerary &&
      itinerary.visibility !== ItineraryVisibility.PUBLIC &&
      body.visibility === ItineraryVisibility.PUBLIC
    )
      setPublish(body);
    else void save(body);
  }
  return (
    <>
      <form onSubmit={submit} className="space-y-5">
        <ErrorBanner
          message={referenceError}
          title="Destination options could not be loaded"
        />
        <ErrorBanner message={error} />
        <Input
          label="Trip title"
          name="title"
          required
          maxLength={200}
          defaultValue={itinerary?.title}
          placeholder="A week of discovery"
        />
        <Textarea
          label="Description"
          name="description"
          defaultValue={itinerary?.description}
          rows={3}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start date"
            name="startDate"
            type="date"
            required
            defaultValue={itinerary?.startDate.slice(0, 10)}
            hint="Day dates are recalculated when the start date changes."
          />
          <Select
            label="Display currency"
            name="displayCurrency"
            defaultValue={itinerary?.displayCurrency || "USD"}
          >
            {Array.from(
              new Set([...currencies, itinerary?.displayCurrency || "USD"]),
            ).map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </Select>
        </div>
        <Select
          label="Countries"
          name="countries"
          multiple
          value={selectedCountries}
          onChange={(event) =>
            setSelectedCountries(
              Array.from(
                event.target.selectedOptions,
                (option) => option.value,
              ),
            )
          }
          hint="Optional. Hold Ctrl (Windows) or Command (Mac) to select several countries."
          disabled={isLoading}
        >
          {countries.map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
          {selectedCountries
            .filter((id) => !countries.some((country) => country.id === id))
            .map((id) => (
              <option key={id} value={id}>
                Saved destination
              </option>
            ))}
        </Select>
        {itinerary ? (
          <Select
            label="Who can see this plan?"
            name="visibility"
            defaultValue={itinerary.visibility}
            options={[
              {
                value: ItineraryVisibility.PRIVATE,
                label: "Private — only you",
              },
              {
                value: ItineraryVisibility.PUBLIC,
                label: "Public — shared with everyone",
              },
            ]}
          />
        ) : (
          <p className="rounded-lg bg-primary-soft p-3 text-sm text-primary">
            New plans are private. You can share yours when it is ready.
          </p>
        )}
        <Button type="submit" isLoading={busy}>
          {itinerary ? "Save changes" : "Create my itinerary"}
        </Button>
      </form>
      <ConfirmDialog
        open={Boolean(publish)}
        onClose={() => !busy && setPublish(null)}
        onConfirm={() => (publish ? save(publish) : undefined)}
        title="Share this plan publicly?"
        description="Everyone will be able to view and clone your itinerary, including its activities and notes. Review the content before sharing."
        confirmLabel="Share publicly"
        variant="primary"
        isLoading={busy}
      />
    </>
  );
}
