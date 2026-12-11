import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Select,
  Button,
  Badge,
} from "@/components/ui";
import { serverApiFetch } from "@/lib/api/server";
import { authorName, type PublicItineraryResults } from "@/lib/api/itineraries";
import { getErrorMessage } from "@/lib/api/client";
import type { PaginatedResponse } from "@/types/api";
import type { CountryItem } from "@/types/reference";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Explore public itineraries",
  description:
    "Find day-by-day travel plans shared by the Passportly community and make a private copy.",
};

export default async function ExploreItineraries({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (key: string) => {
    const val = params[key];
    return Array.isArray(val) ? val[0] || "" : val || "";
  };
  const positive = (key: string) =>
    /^\d+$/.test(first(key)) && Number(first(key)) > 0
      ? Number(first(key))
      : undefined;
  const page = positive("page") || 1;
  const search = first("search").trim();
  const countryId = /^[a-f\d]{24}$/i.test(first("countryId"))
    ? first("countryId")
    : "";
  const minDays = positive("minDays");
  const maxDays = positive("maxDays");
  const sortBy = ["createdAt", "startDate", "title", "cloneCount"].includes(
    first("sortBy"),
  )
    ? first("sortBy")
    : "createdAt";
  const sortOrder = first("sortOrder") === "asc" ? "asc" : "desc";
  let result: PublicItineraryResults | null = null;
  let error = "";
  let countries: CountryItem[] = [];
  let countryError = "";
  const responses = await Promise.allSettled([
    minDays && maxDays && minDays > maxDays
      ? Promise.reject(new Error("Minimum days must not exceed maximum days."))
      : serverApiFetch<PublicItineraryResults>("/itineraries/public/search", {
          query: {
            page,
            limit: 12,
            search,
            countryId,
            minDays,
            maxDays,
            sortBy,
            sortOrder,
          },
        }),
    serverApiFetch<PaginatedResponse<CountryItem>>("/countries", {
      query: { limit: 100 },
    }),
  ]);
  if (responses[0].status === "fulfilled") result = responses[0].value;
  else error = getErrorMessage(responses[0].reason);
  if (responses[1].status === "fulfilled") {
    countries = responses[1].value.data;
    try {
      const remaining = await Promise.all(
        Array.from(
          { length: Math.max(0, responses[1].value.totalPages - 1) },
          (_, index) =>
            serverApiFetch<PaginatedResponse<CountryItem>>("/countries", {
              query: { page: index + 2, limit: 100 },
            }),
        ),
      );
      countries = [
        ...countries,
        ...remaining.flatMap((response) => response.data),
      ].sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      countryError =
        "Some country filters could not be loaded. You can still search by title.";
    }
  } else
    countryError =
      "Country filters are temporarily unavailable. You can still search by title.";
  function pageUrl(next: number) {
    const query = new URLSearchParams({
      search,
      countryId,
      sortBy,
      sortOrder,
      page: String(next),
    });
    if (minDays) query.set("minDays", String(minDays));
    if (maxDays) query.set("maxDays", String(maxDays));
    return `/itineraries/explore?${query}`;
  }
  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">
            Community travel plans
          </p>
          <h1 className="mt-2 text-3xl font-bold text-text">
            Your next trip starts here
          </h1>
          <p className="mt-2 text-text-muted">
            Explore a plan, borrow an idea, and make it your own.
          </p>
        </div>
        <Link
          href="/itineraries"
          className="font-semibold text-primary underline"
        >
          My itineraries
        </Link>
      </header>
      <Card>
        <form
          action="/itineraries/explore"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Input
            label="Search plans"
            name="search"
            defaultValue={search}
            placeholder="A city, country, or trip idea"
          />
          <Select label="Country" name="countryId" defaultValue={countryId}>
            <option value="">All countries</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </Select>
          <Input
            label="Minimum days"
            name="minDays"
            type="number"
            min="1"
            defaultValue={minDays}
          />
          <Input
            label="Maximum days"
            name="maxDays"
            type="number"
            min="1"
            defaultValue={maxDays}
          />
          <Select
            label="Sort by"
            name="sortBy"
            defaultValue={sortBy}
            options={[
              { value: "createdAt", label: "Newest plans" },
              { value: "cloneCount", label: "Most copied" },
              { value: "startDate", label: "Start date" },
              { value: "title", label: "Title" },
            ]}
          />
          <Select
            label="Order"
            name="sortOrder"
            defaultValue={sortOrder}
            options={[
              { value: "desc", label: "Descending" },
              { value: "asc", label: "Ascending" },
            ]}
          />
          <div className="flex items-end gap-3">
            <Button type="submit">Find inspiration</Button>
            <Link
              href="/itineraries/explore"
              className="text-sm text-primary underline"
            >
              Reset
            </Link>
          </div>
        </form>
      </Card>
      <ErrorBanner message={countryError} />
      <ErrorBanner message={error} />
      {result && (
        <>
          <p className="text-sm text-text-muted">
            {result.pagination.total} shared plans
          </p>
          {!result.items.length ? (
            <EmptyState
              title="No plans found"
              description="Try another destination or a wider duration range."
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {result.items.map((plan) => (
                <Card key={plan._id} className="flex flex-col gap-3">
                  <Badge variant="info">{plan.days.length} days</Badge>
                  <h2 className="text-xl font-semibold text-text">
                    <Link
                      className="hover:text-primary"
                      href={`/itineraries/public/${plan._id}`}
                    >
                      {plan.title}
                    </Link>
                  </h2>
                  <p className="line-clamp-3 text-sm text-text-muted">
                    {plan.description || "A new adventure, one day at a time."}
                  </p>
                  <p className="text-xs text-text-subtle">
                    By {authorName(plan)} · Copied {plan.cloneCount} times
                  </p>
                  <Link
                    className="mt-auto font-semibold text-primary underline"
                    href={`/itineraries/public/${plan._id}`}
                  >
                    See the plan →
                  </Link>
                </Card>
              ))}
            </div>
          )}
          {result.pagination.totalPages > 1 && (
            <nav
              aria-label="Itinerary results pages"
              className="flex items-center justify-between"
            >
              <span className="text-sm text-text-muted">
                Page {page} of {result.pagination.totalPages}
              </span>
              <div className="flex gap-4">
                {page > 1 && (
                  <Link
                    className="text-primary underline"
                    href={pageUrl(page - 1)}
                  >
                    Previous
                  </Link>
                )}
                {page < result.pagination.totalPages && (
                  <Link
                    className="text-primary underline"
                    href={pageUrl(page + 1)}
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
