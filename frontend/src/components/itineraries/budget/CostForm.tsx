"use client";
import { useState, type FormEvent } from "react";
import { Button, Input, Select, Textarea, ErrorBanner } from "@/components/ui";
import { BudgetCategory, TransportMode } from "@/types/enums";
import type {
  BudgetEntry,
  BudgetInput,
  BudgetItinerary,
  TransportCost,
  TransportInput,
} from "@/lib/api/itinerary-budget";

export type CostFormProps = { plan: BudgetItinerary; busy: boolean } & (
  | {
      kind: "budget";
      entry?: BudgetEntry;
      onSave: (body: BudgetInput, dayId: string) => Promise<void>;
    }
  | {
      kind: "transport";
      entry?: TransportCost;
      onSave: (body: TransportInput) => Promise<void>;
    }
);
export function CostForm(props: CostFormProps) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) || "").trim();
    const amount = Number(text("amount"));
    const currency = text("currency").toUpperCase();
    if (
      !Number.isFinite(amount) ||
      amount < 0 ||
      !/^\d+(?:\.\d{1,2})?$/.test(text("amount"))
    ) {
      setError("Enter a nonnegative amount with at most two decimal places.");
      return;
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      setError("Enter a valid three-letter currency code.");
      return;
    }
    setError("");
    if (props.kind === "budget") {
      const dayId = props.entry?.dayId || text("dayId");
      void props.onSave(
        {
          amount,
          currency,
          notes: text("notes"),
          title: text("title"),
          category: text("category") as BudgetCategory,
        },
        dayId,
      );
    } else
      void props.onSave({
        amount,
        currency,
        notes: text("notes"),
        mode: text("mode") as TransportMode,
        fromCityName: text("fromCityName"),
        toCityName: text("toCityName"),
        ...(text("departureDayId")
          ? { departureDayId: text("departureDayId") }
          : {}),
      });
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBanner message={error} />
      {props.kind === "budget" ? (
        <>
          <Select
            label="Day"
            name="dayId"
            defaultValue={props.entry?.dayId || props.plan.days[0]?._id}
            disabled={Boolean(props.entry)}
            required
          >
            {props.plan.days.map((day) => (
              <option key={day._id} value={day._id}>
                Day {day.dayNumber} · {day.cityName || day.date.slice(0, 10)}
              </option>
            ))}
          </Select>
          <Input
            label="Expense title"
            name="title"
            required
            defaultValue={props.entry?.title}
          />
          <Select
            label="Category"
            name="category"
            defaultValue={props.entry?.category || BudgetCategory.FOOD}
          >
            {Object.values(BudgetCategory).map((category) => (
              <option key={category} value={category}>
                {category.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
        </>
      ) : (
        <>
          <Select
            label="Transport mode"
            name="mode"
            defaultValue={props.entry?.mode || TransportMode.OTHER}
          >
            {Object.values(TransportMode).map((mode) => (
              <option key={mode}>{mode}</option>
            ))}
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="From city"
              name="fromCityName"
              defaultValue={props.entry?.fromCityName}
            />
            <Input
              label="To city"
              name="toCityName"
              defaultValue={props.entry?.toCityName}
            />
          </div>
          <Select
            label="Departure day (optional)"
            name="departureDayId"
            defaultValue={props.entry?.departureDayId || ""}
          >
            <option value="">
              {props.entry?.departureDayId
                ? "Keep current day"
                : "Not specified"}
            </option>
            {props.plan.days.map((day) => (
              <option key={day._id} value={day._id}>
                Day {day.dayNumber} · {day.cityName || day.date.slice(0, 10)}
              </option>
            ))}
          </Select>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Original amount"
          name="amount"
          type="number"
          min="0"
          step="0.01"
          required
          defaultValue={props.entry?.amount ?? 0}
        />
        <Input
          label="Original currency"
          name="currency"
          required
          pattern="[A-Za-z]{3}"
          maxLength={3}
          defaultValue={props.entry?.currency || props.plan.displayCurrency}
          hint="Must be a currency supported by the reference countries."
        />
      </div>
      <Textarea label="Notes" name="notes" defaultValue={props.entry?.notes} />
      <Button type="submit" isLoading={props.busy}>
        Save cost
      </Button>
    </form>
  );
}
