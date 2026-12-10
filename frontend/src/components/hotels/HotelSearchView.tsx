"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Pagination,
  Select,
} from "@/components/ui";
import { useCitySearch } from "@/hooks/useReferenceData";
import { resolveAssetUrl } from "@/lib/api/client";
import {
  hotelDetailsHref,
  hotelSearchHref,
  validateHotelSearch,
  type HotelSearchErrors,
  type HotelSearchForm,
  type HotelSearchPage,
} from "@/lib/api/hotels";

const money = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

interface Props {
  query: HotelSearchForm;
  results: HotelSearchPage | null;
  error: string | null;
  initialErrors: HotelSearchErrors;
  searched: boolean;
}

export function HotelSearchView({
  query,
  results,
  error,
  initialErrors,
  searched,
}: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const router = useRouter();
  const [form, setForm] = useState(query);
  const [errors, setErrors] = useState(initialErrors);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [pending, startTransition] = useTransition();
  const { cities, isLoading: loadingCities } = useCitySearch(
    showSuggestions && form.destination.length >= 2 ? form.destination : "",
    undefined,
    6,
  );
  const update = (key: keyof HotelSearchForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  function submit(event: FormEvent) {
    event.preventDefault();
    const next = { ...form, destination: form.destination.trim(), page: "1" };
    const validation = validateHotelSearch(next);
    setErrors(validation);
    if (Object.keys(validation).length) return;
    setShowSuggestions(false);
    startTransition(() => router.push(hotelSearchHref(next)));
  }
  function resetFilters() {
    const next = {
      ...form,
      minPrice: "",
      maxPrice: "",
      starRating: "",
      minRating: "",
      amenities: "",
      sortBy: "price",
      sortOrder: "asc",
      page: "1",
    };
    setForm(next);
    if (!Object.keys(validateHotelSearch(next)).length)
      startTransition(() => router.push(hotelSearchHref(next)));
  }
  return (
    <div className="space-y-7" aria-busy={pending}>
      <header className="rounded-2xl border border-primary/15 bg-primary-soft p-6 sm:p-8">
        <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
          <Building2 className="h-4 w-4" /> Find your next stay
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Somewhere you&apos;ll love to stay.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted">
          Explore hotels by destination, compare rooms for your whole stay, and
          make room for your next adventure.
        </p>
      </header>
      <form onSubmit={submit}>
        <fieldset disabled={!ready} className="min-w-0 w-full space-y-6">
          <Card className="relative z-10">
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1.2fr_.7fr_.7fr_auto]">
              <div className="relative">
                <Input
                  label="Destination"
                  placeholder="City or country"
                  autoComplete="off"
                  value={form.destination}
                  error={errors.destination}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() =>
                    setTimeout(() => setShowSuggestions(false), 150)
                  }
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      destination: event.target.value,
                      city: "",
                      country: "",
                    }));
                    setShowSuggestions(true);
                  }}
                />
                {showSuggestions &&
                  form.destination.length >= 2 &&
                  (cities.length > 0 || loadingCities) && (
                    <div
                      className="absolute top-full z-30 mt-1 w-full rounded-lg border border-border bg-surface p-1 shadow-md"
                      role="listbox"
                      aria-label="Destination suggestions"
                    >
                      {loadingCities && (
                        <p className="p-3 text-xs text-text-muted">
                          Finding cities…
                        </p>
                      )}
                      {cities.map((city) => (
                        <button
                          key={city.id}
                          type="button"
                          role="option"
                          aria-selected={form.city === city.id}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setForm((current) => ({
                              ...current,
                              destination: city.name,
                              city: city.id,
                              country: "",
                            }));
                            setShowSuggestions(false);
                          }}
                          className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-text hover:bg-primary-soft"
                        >
                          <span>{city.name}</span>
                          <span className="text-xs text-text-muted">
                            {city.countryCode}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
              </div>
              <Input
                label="Check-in"
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={form.checkIn}
                error={errors.checkIn}
                onChange={(event) => update("checkIn", event.target.value)}
              />
              <Input
                label="Check-out"
                type="date"
                required
                min={form.checkIn || new Date().toISOString().slice(0, 10)}
                value={form.checkOut}
                error={errors.checkOut}
                onChange={(event) => update("checkOut", event.target.value)}
              />
              <Input
                label="Guests"
                type="number"
                required
                min={1}
                max={2000}
                value={form.guests}
                error={errors.guests}
                onChange={(event) => update("guests", event.target.value)}
              />
              <Input
                label="Rooms"
                type="number"
                required
                min={1}
                max={20}
                value={form.rooms}
                error={errors.rooms}
                onChange={(event) => update("rooms", event.target.value)}
              />
              <Button
                type="submit"
                variant="accent"
                className="mt-6"
                isLoading={pending}
              >
                <Search className="h-4 w-4" /> Search
              </Button>
            </div>
          </Card>
          <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <Card className="space-y-5 lg:sticky lg:top-24">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-semibold text-text">
                  <SlidersHorizontal className="h-4 w-4" /> Filters
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  disabled={pending}
                >
                  Reset
                </Button>
              </div>
              <div>
                <p className="mb-3 text-sm font-medium text-text">
                  Price per night
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Minimum"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Any"
                    value={form.minPrice}
                    error={errors.minPrice}
                    onChange={(event) => update("minPrice", event.target.value)}
                  />
                  <Input
                    label="Maximum"
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Any"
                    value={form.maxPrice}
                    error={errors.maxPrice}
                    onChange={(event) => update("maxPrice", event.target.value)}
                  />
                </div>
              </div>
              <Select
                label="Star class"
                value={form.starRating}
                error={errors.starRating}
                onChange={(event) => update("starRating", event.target.value)}
                options={[
                  { value: "", label: "Any star class" },
                  ...[5, 4, 3, 2, 1].map((rating) => ({
                    value: String(rating),
                    label: `${rating} stars`,
                  })),
                ]}
              />
              <Select
                label="Guest rating"
                value={form.minRating}
                error={errors.minRating}
                onChange={(event) => update("minRating", event.target.value)}
                options={[
                  { value: "", label: "Any guest rating" },
                  { value: "4.5", label: "Exceptional · 4.5+" },
                  { value: "4", label: "Very good · 4+" },
                  { value: "3", label: "Good · 3+" },
                ]}
              />
              <Input
                label="Amenities"
                placeholder="wifi, pool, parking"
                hint="Comma separated; every amenity must match."
                value={form.amenities}
                error={errors.amenities}
                onChange={(event) => update("amenities", event.target.value)}
              />
              <Button type="submit" fullWidth isLoading={pending}>
                Apply filters
              </Button>
            </Card>
            <section className="min-w-0 space-y-4" aria-label="Hotel results">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-text">
                    {results
                      ? `${results.total} ${results.total === 1 ? "stay" : "stays"} found`
                      : "Your next destination awaits"}
                  </h2>
                  {results && (
                    <p className="mt-1 text-sm text-text-muted">
                      Available for your dates and travel party
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Select
                    aria-label="Sort hotels"
                    value={form.sortBy}
                    error={errors.sortBy}
                    onChange={(event) => update("sortBy", event.target.value)}
                    options={[
                      { value: "price", label: "Price per night" },
                      { value: "rating", label: "Guest rating" },
                      { value: "starRating", label: "Star class" },
                      { value: "name", label: "Hotel name" },
                    ]}
                  />
                  <Select
                    aria-label="Sort order"
                    value={form.sortOrder}
                    onChange={(event) =>
                      update("sortOrder", event.target.value)
                    }
                    options={[
                      { value: "asc", label: "Ascending" },
                      { value: "desc", label: "Descending" },
                    ]}
                  />
                </div>
              </div>
              {pending && (
                <p role="status" className="text-sm text-primary">
                  Updating hotel results…
                </p>
              )}
              <ErrorBanner
                title="We couldn’t load these stays"
                message={error}
                onRetry={() => startTransition(() => router.refresh())}
              />
              {!searched && (
                <EmptyState
                  title="Find a stay that fits your trip"
                  description="Enter a city or country, your dates, and the number of guests and rooms to see live availability."
                  icon={<Search className="h-6 w-6" />}
                />
              )}
              {searched && Object.keys(initialErrors).length > 0 && (
                <EmptyState
                  title="Check your search details"
                  description="Correct the fields above to see available stays."
                  icon={<CalendarDays className="h-6 w-6" />}
                />
              )}
              {results?.total === 0 && (
                <EmptyState
                  title="No stays found for this search"
                  description="Try different dates, another destination, or fewer filters. Your search details are saved above."
                  icon={<Building2 className="h-6 w-6" />}
                />
              )}
              {results && results.total > 0 && results.data.length === 0 && (
                <EmptyState
                  title="This results page is empty"
                  description="Return to the first page of available stays."
                  action={
                    <Button
                      onClick={() =>
                        startTransition(() =>
                          router.push(hotelSearchHref({ ...query, page: "1" })),
                        )
                      }
                    >
                      First page
                    </Button>
                  }
                />
              )}
              {results?.data.map((hotel) => {
                const image = resolveAssetUrl(hotel.images?.[0]?.url);
                return (
                  <Card
                    key={hotel._id}
                    padded={false}
                    className="overflow-hidden transition-shadow hover:shadow-md"
                  >
                    <div className="grid sm:grid-cols-[210px_minmax(0,1fr)]">
                      <div className="relative flex min-h-44 items-center justify-center bg-surface-muted text-primary sm:min-h-56">
                        {image ? (
                          <Image
                            src={image}
                            alt={hotel.name}
                            fill
                            sizes="(min-width: 640px) 210px, 100vw"
                            className="object-cover"
                          />
                        ) : (
                          <Building2
                            className="h-14 w-14 opacity-40"
                            aria-label="Hotel photo unavailable"
                          />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-col p-5">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-1 text-xs font-semibold text-accent">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {hotel.starRating}-star hotel
                          </span>
                          {hotel.reviewCount > 0 ? (
                            <Badge variant="primary">
                              {hotel.averageRating.toFixed(1)} / 5 ·{" "}
                              {hotel.reviewCount} reviews
                            </Badge>
                          ) : (
                            <span className="text-xs text-text-subtle">
                              No reviews yet
                            </span>
                          )}
                        </div>
                        <Link
                          href={hotelDetailsHref(hotel._id, query)}
                          className="text-xl font-bold text-text hover:text-primary"
                        >
                          {hotel.name}
                        </Link>
                        <p className="mt-1 flex items-center gap-1 text-xs text-text-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {[hotel.cityName, hotel.countryCode]
                            .filter(Boolean)
                            .join(", ") || hotel.address}
                        </p>
                        {hotel.description && (
                          <p className="mt-3 line-clamp-2 text-sm text-text-muted">
                            {hotel.description}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {hotel.amenities?.slice(0, 4).map((amenity) => (
                            <Badge key={amenity}>{amenity}</Badge>
                          ))}
                        </div>
                        <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                          <p className="flex items-center gap-1 text-xs text-text-muted">
                            <Users className="h-3.5 w-3.5" />
                            {hotel.availableRoomCount} available{" "}
                            {hotel.availableRoomCount === 1 ? "unit" : "units"}
                          </p>
                          <div className="text-right">
                            <p className="text-xs text-text-subtle">
                              From{" "}
                              <strong className="text-xl text-text">
                                {money(hotel.pricePerNight, hotel.currency)}
                              </strong>{" "}
                              / night
                            </p>
                            <p className="mt-1 text-xs text-text-muted">
                              {money(
                                hotel.cheapestRoomStayPrice,
                                hotel.currency,
                              )}{" "}
                              per room · {hotel.nights}{" "}
                              {hotel.nights === 1 ? "night" : "nights"}
                            </p>
                            <Link
                              href={hotelDetailsHref(hotel._id, query)}
                              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                            >
                              View rooms <ArrowRight className="h-4 w-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
              {results && (
                <Pagination
                  page={results.page}
                  totalPages={results.totalPages}
                  total={results.total}
                  onPageChange={(page) =>
                    startTransition(() =>
                      router.push(
                        hotelSearchHref({ ...query, page: String(page) }),
                      ),
                    )
                  }
                />
              )}
            </section>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
