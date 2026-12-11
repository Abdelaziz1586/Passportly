import { apiFetch } from "@/lib/api/client";
import { BudgetCategory, TransportMode } from "@/types/enums";

export interface BudgetEntry {
  _id: string;
  dayId: string;
  title: string;
  category: BudgetCategory;
  amount: number;
  currency: string;
  notes?: string;
}
export interface TransportCost {
  _id: string;
  mode: TransportMode;
  amount: number;
  currency: string;
  notes?: string;
  fromCityName?: string;
  toCityName?: string;
  departureDayId?: string | null;
}
export interface BudgetItinerary {
  _id: string;
  title: string;
  displayCurrency: string;
  days: {
    _id: string;
    dayNumber: number;
    date: string;
    cityName?: string;
    budgetEntries: BudgetEntry[];
  }[];
  transportCosts: TransportCost[];
}
export interface BudgetSummary {
  currency: string;
  total: number;
  totalsByCategory: Record<string, number>;
  entries: {
    type: "BUDGET_ENTRY" | "TRANSPORT_COST";
    category: string;
    title: string;
    originalAmount: number;
    originalCurrency: string;
    convertedAmount: number;
  }[];
}
export interface BudgetInput {
  title: string;
  category: BudgetCategory;
  amount: number;
  currency: string;
  notes: string;
}
export interface TransportInput {
  mode: TransportMode;
  amount: number;
  currency: string;
  notes: string;
  fromCityName: string;
  toCityName: string;
  departureDayId?: string;
}
const root = (id: string) => `/itineraries/${encodeURIComponent(id)}`;
export const itineraryBudgetApi = {
  get: (id: string) => apiFetch<BudgetItinerary>(root(id)),
  summary: (id: string, currency: string) =>
    apiFetch<BudgetSummary>(`${root(id)}/budget-summary`, {
      query: { currency },
    }),
  addEntry: (id: string, dayId: string, body: BudgetInput) =>
    apiFetch(`${root(id)}/days/${encodeURIComponent(dayId)}/budgets`, {
      method: "POST",
      body,
    }),
  updateEntry: (id: string, body: BudgetInput) =>
    apiFetch(`/budgets/${encodeURIComponent(id)}`, { method: "PATCH", body }),
  deleteEntry: (id: string) =>
    apiFetch(`/budgets/${encodeURIComponent(id)}`, { method: "DELETE" }),
  addTransport: (id: string, body: TransportInput) =>
    apiFetch(`${root(id)}/transport-costs`, { method: "POST", body }),
  updateTransport: (id: string, body: TransportInput) =>
    apiFetch(`/transport-costs/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body,
    }),
  deleteTransport: (id: string) =>
    apiFetch(`/transport-costs/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
