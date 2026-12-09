import Link from 'next/link';
import { CalendarCheck2, Globe2, ShieldCheck, Wallet } from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui';

const HIGHLIGHTS = [
  {
    title: 'Concurrency-Safe Holds',
    description:
      'Atomic seat holds and transactional multi-room hotel locks protect inventory while you check out with Stripe.',
    icon: ShieldCheck,
    href: '/flights',
    cta: 'Search flights',
  },
  {
    title: 'Day-by-Day Itineraries',
    description:
      'Organize days, cities, activities, and intercity transport — then clone or share public itineraries cleanly.',
    icon: CalendarCheck2,
    href: '/itineraries/explore',
    cta: 'Explore itineraries',
  },
  {
    title: 'Live FX Budgeting',
    description:
      'Track food, lodging, transit, and activities with backend-cached currency conversions in your preferred currency.',
    icon: Wallet,
    href: '/itineraries',
    cta: 'Open planner',
  },
  {
    title: 'Global Reference Data',
    description:
      'Consistent seeded countries, cities, attractions, and IANA airport time zones across every itinerary and ticket.',
    icon: Globe2,
    href: '/blog',
    cta: 'Read community stories',
  },
];

export function PlatformHighlights() {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-text">Built for End-to-End Travel Planning</h2>
        <p className="text-sm text-text-muted">
          Everything from flight holds and hotel reservations to trip budgets and community guides in one workspace.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
              <CardHeader className="mb-2">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <Link
                href={item.href}
                className="mt-2 inline-flex text-sm font-semibold text-primary hover:text-primary-hover"
              >
                {item.cta} →
              </Link>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
