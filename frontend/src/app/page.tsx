import type { Metadata } from 'next';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import {
  DiscoveryPreviewSection,
  PublicBlogPreview,
  PublicItineraryPreview,
} from '@/components/home/DiscoveryPreviewSection';
import { HeroSearchCard } from '@/components/home/HeroSearchCard';
import { PlatformHighlights } from '@/components/home/PlatformHighlights';
import { Badge, Button } from '@/components/ui';
import { BRAND } from '@/config/theme';
import { serverApiFetch } from '@/lib/api/server';
import { PaginatedResponse } from '@/types/api';
import { CountryItem } from '@/types/reference';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `${BRAND.name} — Travel Planning & Booking Platform`,
  description:
    'Search flights and hotels, plan day-by-day itineraries with FX budgeting, and share travel stories on Passportly.',
};

interface RawPublicItinerary {
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  days?: unknown[];
  displayCurrency?: string;
  user?: { firstName?: string; lastName?: string } | string;
}

interface RawPublicItinerarySearch {
  items?: RawPublicItinerary[];
}

interface RawBlogPost {
  id: string;
  title: string;
  excerpt?: string;
  tags?: string[];
  likesCount?: number;
  author?: { firstName?: string; lastName?: string } | string;
}

export default async function HomePage() {
  const [itinerariesRes, postsRes, countriesRes] = await Promise.allSettled([
    serverApiFetch<RawPublicItinerarySearch>('/itineraries/public/search', {
      query: { limit: 3 },
    }),
    serverApiFetch<PaginatedResponse<RawBlogPost>>('/posts', {
      query: { limit: 3 },
    }),
    serverApiFetch<PaginatedResponse<CountryItem>>('/countries', {
      query: { limit: 6, sortBy: 'name', sortOrder: 'asc' },
    }),
  ]);

  const itineraries: PublicItineraryPreview[] =
    itinerariesRes.status === 'fulfilled' && Array.isArray(itinerariesRes.value.items)
      ? itinerariesRes.value.items
          .map((item) => {
            const id = item.id || item._id || '';
            const authorObj = typeof item.user === 'object' && item.user !== null ? item.user : null;
            return {
              id,
              title: item.title || 'Untitled Itinerary',
              description: item.description,
              daysCount: Array.isArray(item.days) ? item.days.length : 0,
              displayCurrency: item.displayCurrency,
              authorName: authorObj
                ? `${authorObj.firstName || ''} ${authorObj.lastName || ''}`.trim()
                : undefined,
            };
          })
          .filter((item) => Boolean(item.id))
      : [];

  const posts: PublicBlogPreview[] =
    postsRes.status === 'fulfilled' && Array.isArray(postsRes.value.data)
      ? postsRes.value.data.map((post) => {
          const authorObj = typeof post.author === 'object' && post.author !== null ? post.author : null;
          return {
            id: post.id,
            title: post.title,
            excerpt: post.excerpt,
            tags: Array.isArray(post.tags) ? post.tags : [],
            likesCount: post.likesCount ?? 0,
            authorName: authorObj
              ? `${authorObj.firstName || ''} ${authorObj.lastName || ''}`.trim()
              : undefined,
          };
        })
      : [];

  const countries: CountryItem[] =
    countriesRes.status === 'fulfilled' && Array.isArray(countriesRes.value.data)
      ? countriesRes.value.data
      : [];

  return (
    <div className="space-y-12">
      <section className="space-y-6 rounded-2xl border border-border bg-primary-soft/50 p-6 sm:p-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <Badge variant="primary">
              <Compass className="h-3.5 w-3.5" />
              All-in-One Travel Platform
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
              {BRAND.tagline}
            </h1>
            <p className="text-base text-text-muted">{BRAND.description}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/register">
              <Button variant="primary">Get Started</Button>
            </Link>
            <Link href="/login">
              <Button variant="outline">Sign In</Button>
            </Link>
          </div>
        </div>

        <HeroSearchCard />
      </section>

      <PlatformHighlights />

      <DiscoveryPreviewSection itineraries={itineraries} posts={posts} countries={countries} />
    </div>
  );
}
