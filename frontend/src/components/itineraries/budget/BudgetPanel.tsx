"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
} from "@/components/ui";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import {
  itineraryBudgetApi as api,
  type BudgetItinerary,
  type BudgetSummary,
  type BudgetEntry,
  type TransportCost,
} from "@/lib/api/itinerary-budget";
import { CostForm } from "./CostForm";

type CostModal =
  | { kind: "budget"; entry?: BudgetEntry }
  | { kind: "transport"; entry?: TransportCost };
export function BudgetPanel({
  id,
  initial,
  initialSummary,
  initialError,
}: {
  id: string;
  initial: BudgetItinerary;
  initialSummary: BudgetSummary | null;
  initialError: string;
}) {
  const [plan, setPlan] = useState(initial);
  const [summary, setSummary] = useState(initialSummary);
  const [currency, setCurrency] = useState(initial.displayCurrency);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [converting, setConverting] = useState(false);
  const [modal, setModal] = useState<CostModal | null>(null);
  const [deleting, setDeleting] = useState<{
    label: string;
    run: () => Promise<unknown>;
  } | null>(null);
  function fxError(err: unknown) {
    return err instanceof ApiError && err.statusCode === 503
      ? "Currency conversion is temporarily unavailable. Original costs remain saved. Try again shortly."
      : getErrorMessage(err);
  }
  async function convert(target: string) {
    setConverting(true);
    setSummary(null);
    setSummaryError("");
    try {
      setSummary(await api.summary(id, target));
    } catch (err) {
      setSummaryError(fxError(err));
    } finally {
      setConverting(false);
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
      await convert(currency);
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }
  function submitCurrency(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = String(new FormData(event.currentTarget).get("currency"))
      .trim()
      .toUpperCase();
    setCurrency(target);
    void convert(target);
  }
  const entries = plan.days.flatMap((day) =>
    day.budgetEntries.map((entry) => ({ entry, day })),
  );
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <Link href={`/itineraries/${id}`} className="text-primary underline">
          ← Day planner
        </Link>
        <p className="text-sm font-semibold text-primary">{plan.title}</p>
        <h1 className="text-3xl font-bold text-text">
          A budget for every adventure
        </h1>
        <p className="text-text-muted">
          Keep original costs in their own currencies. Compare the whole trip in
          one display currency.
        </p>
      </header>
      <ErrorBanner message={error} />
      <Card className="space-y-4">
        <form
          onSubmit={submitCurrency}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="w-48">
            <Input
              label="Display currency"
              name="currency"
              defaultValue={currency}
              required
              pattern="[A-Za-z]{3}"
              maxLength={3}
            />
          </div>
          <Button
            type="submit"
            disabled={busy || converting}
            isLoading={converting}
          >
            Update totals
          </Button>
        </form>
        <ErrorBanner
          message={summaryError}
          onRetry={() => void convert(currency)}
        />
        {summary && (
          <>
            <p className="text-sm text-text-muted">Estimated trip total</p>
            <p className="text-4xl font-bold text-primary">
              {summary.total.toFixed(2)}{" "}
              <span className="text-xl">{summary.currency}</span>
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(summary.totalsByCategory).map(
                ([category, total]) => (
                  <div
                    key={category}
                    className="rounded-lg bg-surface-muted p-3"
                  >
                    <p className="text-xs text-text-muted">
                      {category.replaceAll("_", " ")}
                    </p>
                    <p className="mt-1 font-semibold text-text">
                      {total.toFixed(2)} {summary.currency}
                    </p>
                  </div>
                ),
              )}
            </div>
            {summary.entries.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">
                    Original and converted costs
                  </caption>
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-3">Expense</th>
                      <th>Original</th>
                      <th>Converted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.entries.map((entry, index) => (
                      <tr
                        key={`${entry.type}-${index}`}
                        className="border-b border-border"
                      >
                        <td className="py-3">{entry.title}</td>
                        <td>
                          {entry.originalAmount.toFixed(2)}{" "}
                          {entry.originalCurrency}
                        </td>
                        <td>
                          {entry.convertedAmount.toFixed(2)} {summary.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Card>
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-text">Daily expenses</h2>
          <Button
            disabled={busy || !plan.days.length}
            onClick={() => setModal({ kind: "budget" })}
          >
            Add expense
          </Button>
        </div>
        {!entries.length && (
          <EmptyState
            title="No daily expenses yet"
            description={
              plan.days.length
                ? "Add food, accommodation, local transport and activity costs."
                : "Add a day in the planner before recording a daily expense."
            }
          />
        )}
        {entries.map(({ entry, day }) => (
          <div
            key={entry._id}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"
          >
            <div>
              <p className="font-medium text-text">{entry.title}</p>
              <p className="text-xs text-text-muted">
                Day {day.dayNumber} · {entry.category.replaceAll("_", " ")}
              </p>
              <p className="text-sm text-text">
                {entry.amount.toFixed(2)} {entry.currency}
              </p>
              <p className="text-sm text-text-muted">{entry.notes}</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => setModal({ kind: "budget", entry })}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                className="text-danger"
                onClick={() =>
                  setDeleting({
                    label: entry.title,
                    run: () => api.deleteEntry(entry._id),
                  })
                }
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </Card>
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-text">
            Intercity transport
          </h2>
          <Button
            disabled={busy}
            onClick={() => setModal({ kind: "transport" })}
          >
            Add transport
          </Button>
        </div>
        {!plan.transportCosts.length && (
          <EmptyState
            title="No intercity costs yet"
            description="Track flights, trains and other transfers between your destinations."
          />
        )}
        {plan.transportCosts.map((entry) => (
          <div
            key={entry._id}
            className="flex flex-wrap justify-between gap-3 border-t border-border pt-3"
          >
            <div>
              <p className="font-medium text-text">
                {entry.fromCityName || "Origin"} →{" "}
                {entry.toCityName || "Destination"}
              </p>
              <p className="text-sm text-text-muted">
                {entry.mode} · {entry.amount.toFixed(2)} {entry.currency}
              </p>
              <p className="text-sm text-text-muted">{entry.notes}</p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => setModal({ kind: "transport", entry })}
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
                    label: "this transport cost",
                    run: () => api.deleteTransport(entry._id),
                  })
                }
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </Card>
      <Modal
        open={Boolean(modal)}
        onClose={() => !busy && setModal(null)}
        title={
          modal?.kind === "budget"
            ? "Daily expense"
            : "Intercity transport cost"
        }
      >
        <ErrorBanner message={error} />
        {modal?.kind === "budget" && (
          <CostForm
            kind="budget"
            entry={modal.entry}
            plan={plan}
            busy={busy}
            onSave={(body, dayId) =>
              mutate(() =>
                modal.entry
                  ? api.updateEntry(modal.entry._id, body)
                  : api.addEntry(id, dayId, body),
              )
            }
          />
        )}
        {modal?.kind === "transport" && (
          <CostForm
            kind="transport"
            entry={modal.entry}
            plan={plan}
            busy={busy}
            onSave={(body) =>
              mutate(() =>
                modal.entry
                  ? api.updateTransport(modal.entry._id, body)
                  : api.addTransport(id, body),
              )
            }
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => !busy && setDeleting(null)}
        onConfirm={() => (deleting ? mutate(deleting.run) : undefined)}
        title="Delete this cost?"
        description={`Permanently remove ${deleting?.label || "this cost"} from your budget.`}
        isLoading={busy}
      />
    </section>
  );
}
