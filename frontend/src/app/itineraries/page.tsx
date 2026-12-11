import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { MyItineraries } from "@/components/itineraries/management/MyItineraries";
import { Button, Input, Select, PageLoading } from "@/components/ui";
import { serverApiFetch } from "@/lib/api/server";
import { getErrorMessage } from "@/lib/api/client";
import type { MyItinerariesResult } from "@/lib/api/itinerary-management";
import { Role } from "@/types/enums";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "My itineraries",
  description:
    "Plan your trips and manage your private and public travel itineraries.",
};
export default async function MyItinerariesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] || "" : value || "";
  };
  const page =
    /^\d+$/.test(first("page")) && Number(first("page")) > 0
      ? Number(first("page"))
      : 1;
  const visibility = ["PUBLIC", "PRIVATE"].includes(first("visibility"))
    ? first("visibility")
    : "";
  const sortBy = ["updatedAt", "createdAt", "title", "startDate"].includes(
    first("sortBy"),
  )
    ? first("sortBy")
    : "updatedAt";
  const search = first("search").trim();
  let result: MyItinerariesResult | null = null;
  let error = "";
  try {
    result = await serverApiFetch<MyItinerariesResult>("/itineraries", {
      withAuthCookies: true,
      query: { page, limit: 12, visibility, search, sortBy, sortOrder: "desc" },
    });
  } catch (err) {
    error = getErrorMessage(err);
  }
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <div className="space-y-8">
        <header className="flex flex-wrap justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">
              Your travel notebook
            </p>
            <h1 className="mt-2 text-3xl font-bold text-text">
              My itineraries
            </h1>
            <p className="mt-2 text-text-muted">
              Big ideas, thoughtful plans, and the freedom to explore.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/itineraries/explore"
              className="text-primary underline"
            >
              Explore community plans
            </Link>
            <Link
              href="/itineraries/new"
              className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
            >
              New itinerary
            </Link>
          </div>
        </header>
        <form
          className="grid gap-4 rounded-xl border border-border bg-surface p-5 sm:grid-cols-4"
          action="/itineraries"
        >
          <Input label="Search" name="search" defaultValue={search} />
          <Select
            label="Visibility"
            name="visibility"
            defaultValue={visibility}
            options={[
              { value: "", label: "All plans" },
              { value: "PRIVATE", label: "Private" },
              { value: "PUBLIC", label: "Public" },
            ]}
          />
          <Select
            label="Sort by"
            name="sortBy"
            defaultValue={sortBy}
            options={[
              { value: "updatedAt", label: "Recently updated" },
              { value: "createdAt", label: "Recently created" },
              { value: "startDate", label: "Start date" },
              { value: "title", label: "Title" },
            ]}
          />
          <div className="flex items-end">
            <Button type="submit">Apply filters</Button>
          </div>
        </form>
        <Suspense fallback={<PageLoading />}>
          <MyItineraries result={result} initialError={error} />
        </Suspense>
      </div>
    </RequireAuth>
  );
}
