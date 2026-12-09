import Link from 'next/link';
import { Compass, Hotel, Map, Newspaper, Plane } from 'lucide-react';
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { BRAND } from '@/config/theme';

const PORTALS = [
  {
    title: 'Flights',
    description: 'Search one-way & round-trip routes with airport time zones and live cabins.',
    href: '/flights',
    icon: Plane,
  },
  {
    title: 'Hotels',
    description: 'Compare stays, room availability across dates, and verified guest reviews.',
    href: '/hotels',
    icon: Hotel,
  },
  {
    title: 'Itineraries',
    description: 'Build day-by-day plans, convert budgets via FX rates, or clone public trips.',
    href: '/itineraries/explore',
    icon: Map,
  },
  {
    title: 'Travel Blog',
    description: 'Explore community stories, tags, and destination highlights from travelers.',
    href: '/blog',
    icon: Newspaper,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-10">
        <Badge variant="primary" className="mb-4">
          <Compass className="h-3.5 w-3.5" />
          {BRAND.name} Platform
        </Badge>
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-text sm:text-4xl">
          {BRAND.tagline}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-text-muted">{BRAND.description}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/flights">
            <Button variant="primary" size="lg">
              Explore Flights
            </Button>
          </Link>
          <Link href="/hotels">
            <Button variant="accent" size="lg">
              Browse Hotels
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="lg">
              Create Traveler Account
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PORTALS.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="group block">
              <Card className="h-full transition-shadow group-hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="group-hover:text-primary">{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
