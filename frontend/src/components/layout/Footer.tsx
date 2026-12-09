import Link from 'next/link';
import { Compass } from 'lucide-react';
import { BRAND } from '@/config/theme';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Compass className="h-4 w-4" />
            </span>
            <span className="font-bold text-text">{BRAND.name}</span>
          </div>
          <p className="text-xs text-text-muted">{BRAND.tagline}</p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-text-muted">
          <Link href="/flights" className="hover:text-primary">
            Flights
          </Link>
          <Link href="/hotels" className="hover:text-primary">
            Hotels
          </Link>
          <Link href="/itineraries/explore" className="hover:text-primary">
            Itineraries
          </Link>
          <Link href="/blog" className="hover:text-primary">
            Travel Blog
          </Link>
          <Link href="/profile" className="hover:text-primary">
            Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
