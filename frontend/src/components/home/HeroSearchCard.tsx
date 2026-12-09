'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Hotel, Map, Newspaper, Plane, Search } from 'lucide-react';
import { Button, Card, Input, Select } from '@/components/ui';
import { useAirportSearch, useCitySearch } from '@/hooks/useReferenceData';
import { CabinClass, TripType } from '@/types/enums';

type SearchTab = 'flights' | 'hotels' | 'itineraries' | 'blog';

const TABS: { id: SearchTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'flights', label: 'Flights', icon: Plane },
  { id: 'hotels', label: 'Hotels', icon: Hotel },
  { id: 'itineraries', label: 'Itineraries', icon: Map },
  { id: 'blog', label: 'Travel Blog', icon: Newspaper },
];

export function HeroSearchCard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<SearchTab>('flights');

  // Flight search state
  const [tripType, setTripType] = React.useState<TripType>(TripType.ROUND_TRIP);
  const [originQuery, setOriginQuery] = React.useState('');
  const [originCode, setOriginCode] = React.useState('');
  const [destQuery, setDestQuery] = React.useState('');
  const [destCode, setDestCode] = React.useState('');
  const [departureDate, setDepartureDate] = React.useState('');
  const [returnDate, setReturnDate] = React.useState('');
  const [adults, setAdults] = React.useState('1');
  const [cabinClass, setCabinClass] = React.useState<CabinClass>(CabinClass.ECONOMY);

  const originResults = useAirportSearch(originQuery, 6);
  const destResults = useAirportSearch(destQuery, 6);

  // Hotel search state
  const [hotelCity, setHotelCity] = React.useState('');
  const [checkIn, setCheckIn] = React.useState('');
  const [checkOut, setCheckOut] = React.useState('');
  const [guests, setGuests] = React.useState('2');
  const hotelCityResults = useCitySearch(hotelCity, undefined, 6);

  // Itinerary & Blog state
  const [itineraryQuery, setItineraryQuery] = React.useState('');
  const [blogQuery, setBlogQuery] = React.useState('');

  const handleFlightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('tripType', tripType);
    if (originCode || originQuery.trim()) params.set('origin', (originCode || originQuery).trim().toUpperCase());
    if (destCode || destQuery.trim()) params.set('destination', (destCode || destQuery).trim().toUpperCase());
    if (departureDate) params.set('departureDate', departureDate);
    if (tripType === TripType.ROUND_TRIP && returnDate) params.set('returnDate', returnDate);
    params.set('adults', adults || '1');
    params.set('cabinClass', cabinClass);
    router.push(`/flights?${params.toString()}`);
  };

  const handleHotelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (hotelCity.trim()) params.set('search', hotelCity.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests) params.set('guests', guests);
    router.push(`/hotels?${params.toString()}`);
  };

  const handleItinerarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (itineraryQuery.trim()) params.set('search', itineraryQuery.trim());
    router.push(`/itineraries/explore${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleBlogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (blogQuery.trim()) params.set('search', blogQuery.trim());
    router.push(`/blog${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <Card className="border-border-strong shadow-md">
      <div className="mb-5 flex flex-wrap gap-2 border-b border-border pb-4" role="tablist">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-surface-muted text-text-muted hover:text-text'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'flights' && (
        <form onSubmit={handleFlightSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-text cursor-pointer">
              <input
                type="radio"
                name="tripType"
                checked={tripType === TripType.ROUND_TRIP}
                onChange={() => setTripType(TripType.ROUND_TRIP)}
                className="accent-primary"
              />
              Round-trip
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-text cursor-pointer">
              <input
                type="radio"
                name="tripType"
                checked={tripType === TripType.ONE_WAY}
                onChange={() => setTripType(TripType.ONE_WAY)}
                className="accent-primary"
              />
              One-way
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Input
                label="From (Airport / IATA)"
                placeholder="e.g. CAI or Cairo"
                value={originQuery}
                onChange={(e) => {
                  setOriginQuery(e.target.value);
                  setOriginCode('');
                }}
              />
              {originQuery.trim().length >= 2 && !originCode && originResults.airports.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-surface shadow-md">
                  {originResults.airports.map((ap) => (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setOriginCode(ap.iataCode);
                        setOriginQuery(`${ap.iataCode} — ${ap.cityName || ap.name}`);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-primary-soft cursor-pointer"
                    >
                      <span className="font-medium text-text">{ap.name}</span>
                      <span className="font-mono font-semibold text-primary">{ap.iataCode}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <Input
                label="To (Airport / IATA)"
                placeholder="e.g. LHR or London"
                value={destQuery}
                onChange={(e) => {
                  setDestQuery(e.target.value);
                  setDestCode('');
                }}
              />
              {destQuery.trim().length >= 2 && !destCode && destResults.airports.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-surface shadow-md">
                  {destResults.airports.map((ap) => (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setDestCode(ap.iataCode);
                        setDestQuery(`${ap.iataCode} — ${ap.cityName || ap.name}`);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-primary-soft cursor-pointer"
                    >
                      <span className="font-medium text-text">{ap.name}</span>
                      <span className="font-mono font-semibold text-primary">{ap.iataCode}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Input
              label="Departure Date"
              type="date"
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
            />

            {tripType === TripType.ROUND_TRIP ? (
              <Input
                label="Return Date"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            ) : (
              <Select
                label="Cabin Class"
                value={cabinClass}
                onChange={(e) => setCabinClass(e.target.value as CabinClass)}
                options={[
                  { value: CabinClass.ECONOMY, label: 'Economy' },
                  { value: CabinClass.PREMIUM_ECONOMY, label: 'Premium Economy' },
                  { value: CabinClass.BUSINESS, label: 'Business' },
                  { value: CabinClass.FIRST, label: 'First' },
                ]}
              />
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <Input
              label="Adults"
              type="number"
              min={1}
              max={9}
              value={adults}
              onChange={(e) => setAdults(e.target.value)}
            />
            {tripType === TripType.ROUND_TRIP && (
              <Select
                label="Cabin Class"
                value={cabinClass}
                onChange={(e) => setCabinClass(e.target.value as CabinClass)}
                options={[
                  { value: CabinClass.ECONOMY, label: 'Economy' },
                  { value: CabinClass.PREMIUM_ECONOMY, label: 'Premium Economy' },
                  { value: CabinClass.BUSINESS, label: 'Business' },
                  { value: CabinClass.FIRST, label: 'First' },
                ]}
              />
            )}
            <div className="flex items-end sm:col-span-1 lg:col-span-2">
              <Button type="submit" variant="accent" size="lg" fullWidth>
                <Search className="h-4 w-4" />
                Search Flights
              </Button>
            </div>
          </div>
        </form>
      )}

      {activeTab === 'hotels' && (
        <form onSubmit={handleHotelSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Input
              label="Destination City or Hotel"
              placeholder="e.g. Tokyo, Cairo, Paris"
              value={hotelCity}
              onChange={(e) => setHotelCity(e.target.value)}
            />
            {hotelCity.trim().length >= 2 && hotelCityResults.cities.length > 0 && (
              <div className="absolute z-20 mt-1 max-h-44 w-full overflow-auto rounded-lg border border-border bg-surface shadow-md">
                {hotelCityResults.cities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setHotelCity(c.name)}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-primary-soft cursor-pointer"
                  >
                    <span className="font-medium text-text">{c.name}</span>
                    <span className="font-mono text-text-muted">{c.countryCode}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Input
            label="Check-in"
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
          />
          <Input
            label="Check-out"
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
          />
          <div className="flex flex-col justify-end gap-2">
            <Input
              label="Guests"
              type="number"
              min={1}
              max={12}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <Button type="submit" variant="accent" size="lg" fullWidth>
              <Search className="h-4 w-4" />
              Search Hotels
            </Button>
          </div>
        </form>
      )}

      {activeTab === 'itineraries' && (
        <form onSubmit={handleItinerarySubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Explore Public Itineraries"
              placeholder="Search by destination, title, or theme (e.g. Japan 7 days)..."
              value={itineraryQuery}
              onChange={(e) => setItineraryQuery(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" size="lg">
            <Search className="h-4 w-4" />
            Explore Itineraries
          </Button>
        </form>
      )}

      {activeTab === 'blog' && (
        <form onSubmit={handleBlogSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Search Community Stories & Guides"
              placeholder="Search travel stories, guides, or tips..."
              value={blogQuery}
              onChange={(e) => setBlogQuery(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" size="lg">
            <Search className="h-4 w-4" />
            Read Travel Blog
          </Button>
        </form>
      )}
    </Card>
  );
}
