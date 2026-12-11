"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  PageLoading,
  Select,
} from "@/components/ui";
import { getErrorMessage } from "@/lib/api/client";
import {
  airportTime,
  itinerarySearchApi as api,
  type DayRange,
  type FlightSuggestions,
  type HotelSuggestions,
  type SearchPlan,
} from "@/lib/api/itinerary-search";

export function ItinerarySearchPanel({ plan }: { plan: SearchPlan }) {
  const [range, setRange] = useState<DayRange>({
    startDay: 1,
    endDay: plan.days.length,
  });
  const [reload, setReload] = useState(0);
  const [hotels, setHotels] = useState<HotelSuggestions | null>(null);
  const [flights, setFlights] = useState<FlightSuggestions | null>(null);
  const [hotelError, setHotelError] = useState("");
  const [flightError, setFlightError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"hotels" | "flights">("hotels");
  useEffect(() => {
    if (!plan.days.length) return;
    const controller = new AbortController();
    setBusy(true);
    setHotelError("");
    setFlightError("");
    setHotels(null);
    setFlights(null);
    Promise.allSettled([
      api.hotels(plan._id, range, controller.signal),
      api.flights(plan._id, range, controller.signal),
    ]).then(([hotelResult, flightResult]) => {
      if (controller.signal.aborted) return;
      if (hotelResult.status === "fulfilled") setHotels(hotelResult.value);
      else setHotelError(getErrorMessage(hotelResult.reason));
      if (flightResult.status === "fulfilled") setFlights(flightResult.value);
      else setFlightError(getErrorMessage(flightResult.reason));
      setBusy(false);
    });
    return () => controller.abort();
  }, [plan._id, plan.days.length, range, reload]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const startDay = Number(data.get("startDay"));
    const endDay = Number(data.get("endDay"));
    if (startDay > endDay) {
      setFormError("The first day must be before or equal to the last day.");
      return;
    }
    setFormError("");
    setRange({ startDay, endDay });
  }
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <Link
          className="text-primary underline"
          href={`/itineraries/${plan._id}`}
        >
          ← Day planner
        </Link>
        <p className="text-sm font-semibold text-primary">{plan.title}</p>
        <h1 className="text-3xl font-bold text-text">
          Find your stays and connections
        </h1>
        <p className="text-text-muted">
          Suggestions follow your itinerary’s cities and dates.
        </p>
      </header>
      {!plan.days.length ? (
        <EmptyState
          title="Add your travel days first"
          description="Choose reference cities in the day planner to discover hotels and flights along your route."
        />
      ) : (
        <>
          <Card>
            <form
              onSubmit={submit}
              className="grid items-end gap-4 sm:grid-cols-3"
            >
              <Select
                label="First day"
                name="startDay"
                defaultValue={range.startDay}
              >
                {plan.days.map((day) => (
                  <option key={day._id} value={day.dayNumber}>
                    Day {day.dayNumber} ·{" "}
                    {day.cityName || day.date.slice(0, 10)}
                  </option>
                ))}
              </Select>
              <Select
                label="Last day"
                name="endDay"
                defaultValue={range.endDay}
              >
                {plan.days.map((day) => (
                  <option key={day._id} value={day.dayNumber}>
                    Day {day.dayNumber} ·{" "}
                    {day.cityName || day.date.slice(0, 10)}
                  </option>
                ))}
              </Select>
              <Button type="submit" isLoading={busy}>
                Find options
              </Button>
            </form>
            <ErrorBanner message={formError} />
          </Card>
          {!plan.days.some((day) => day.city) && (
            <Alert title="Choose reference cities">
              Your days need selected reference cities before hotel or flight
              suggestions are available.
            </Alert>
          )}
          <div
            role="tablist"
            aria-label="Travel suggestions"
            className="flex gap-2"
          >
            <Button
              id="hotel-tab"
              role="tab"
              aria-selected={tab === "hotels"}
              aria-controls="hotel-results"
              variant={tab === "hotels" ? "primary" : "outline"}
              onClick={() => setTab("hotels")}
            >
              Hotels
            </Button>
            <Button
              id="flight-tab"
              role="tab"
              aria-selected={tab === "flights"}
              aria-controls="flight-results"
              variant={tab === "flights" ? "primary" : "outline"}
              onClick={() => setTab("flights")}
            >
              Flights
            </Button>
          </div>
          <Alert>
            These are suggestions. Availability and prices are checked again in
            the hotel or flight booking flow.
          </Alert>
          {busy && (
            <PageLoading message="Searching your selected itinerary days..." />
          )}
          <div
            id="hotel-results"
            role="tabpanel"
            aria-labelledby="hotel-tab"
            hidden={tab !== "hotels"}
            className="space-y-5"
          >
            <ErrorBanner
              message={hotelError}
              onRetry={() => setReload((value) => value + 1)}
            />
            {hotels && !hotels.stays.length && (
              <EmptyState
                title="No city stays in this range"
                description="Choose reference cities on your itinerary days, then search again."
              />
            )}
            {hotels?.stays.map((stay, index) => (
              <Card key={`${stay.cityId}-${index}`} className="space-y-4">
                <h2 className="text-xl font-semibold text-text">
                  {stay.cityName || "Your destination"} · Days {stay.startDay}–
                  {stay.endDay}
                </h2>
                <p className="text-sm text-text-muted">
                  Check in {stay.checkInDate.slice(0, 10)} · Check out{" "}
                  {stay.checkOutDate.slice(0, 10)}
                </p>
                {!stay.hotels.length && (
                  <EmptyState
                    title="No available hotels for this stay"
                    description="Try different dates or browse all hotels."
                    action={
                      <Link className="text-primary underline" href="/hotels">
                        Browse hotels
                      </Link>
                    }
                  />
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  {stay.hotels.map((hotel) => {
                    const query = new URLSearchParams({
                      checkIn: stay.checkInDate.slice(0, 10),
                      checkOut: stay.checkOutDate.slice(0, 10),
                      guests: "1",
                    });
                    return (
                      <article
                        key={hotel._id}
                        className="space-y-2 rounded-xl border border-border p-4"
                      >
                        <Badge variant="info">{hotel.starRating} star</Badge>
                        <h3 className="font-semibold text-text">
                          {hotel.name}
                        </h3>
                        <p className="text-sm text-text-muted">
                          {hotel.address}
                        </p>
                        <p className="line-clamp-2 text-sm text-text-muted">
                          {hotel.description}
                        </p>
                        <Link
                          className="inline-block text-sm font-semibold text-primary underline"
                          href={`/hotels/${hotel._id}?${query}`}
                        >
                          View rooms and prices →
                        </Link>
                      </article>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
          <div
            id="flight-results"
            role="tabpanel"
            aria-labelledby="flight-tab"
            hidden={tab !== "flights"}
            className="space-y-4"
          >
            <ErrorBanner
              message={flightError}
              onRetry={() => setReload((value) => value + 1)}
            />
            {flights && !flights.routes.length && (
              <EmptyState
                title="No intercity flights needed in this range"
                description="Flight suggestions appear when consecutive days move between different reference cities."
              />
            )}
            {flights &&
              flights.routes.length > 0 &&
              !flights.flights.length && (
                <EmptyState
                  title="No flights matched these city transitions"
                  description="Try another date range or browse the full flight search."
                  action={
                    <Link className="text-primary underline" href="/flights">
                      Browse flights
                    </Link>
                  }
                />
              )}
            {flights?.flights.map((flight) => (
              <Card key={flight._id} className="space-y-3">
                <div className="flex flex-wrap justify-between gap-3">
                  <h2 className="text-lg font-semibold text-text">
                    {flight.departureAirport.iataCode} →{" "}
                    {flight.arrivalAirport.iataCode}
                  </h2>
                  <Badge variant="info">
                    {flight.airline.name} · {flight.flightNumber}
                  </Badge>
                </div>
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <p className="font-medium text-text">
                      {flight.departureAirport.name}
                    </p>
                    <p className="text-text-muted">
                      {airportTime(
                        flight.departureTime,
                        flight.departureAirport,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-text">
                      {flight.arrivalAirport.name}
                    </p>
                    <p className="text-text-muted">
                      {airportTime(flight.arrivalTime, flight.arrivalAirport)}
                    </p>
                  </div>
                </div>
                <Link
                  className="inline-block text-sm font-semibold text-primary underline"
                  href={`/flights/${flight._id}`}
                >
                  View flight and cabins →
                </Link>
              </Card>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
