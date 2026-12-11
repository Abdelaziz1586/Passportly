import Link from 'next/link';
import { ArrowRight, BookOpen, Compass, MapPin } from 'lucide-react';
import { Badge, Button, Card, CardDescription, CardHeader, CardTitle, EmptyState } from '@/components/ui';
import { CountryItem } from '@/types/reference';

export interface PublicItineraryPreview {
  id: string;
  title: string;
  description?: string;
  daysCount: number;
  displayCurrency?: string;
  authorName?: string;
}

export interface PublicBlogPreview {
  id: string;
  title: string;
  excerpt?: string;
  tags: string[];
  authorName?: string;
  likesCount: number;
}

export interface DiscoveryPreviewSectionProps {
  itineraries: PublicItineraryPreview[];
  posts: PublicBlogPreview[];
  countries: CountryItem[];
}

export function DiscoveryPreviewSection({
  itineraries,
  posts,
  countries,
}: DiscoveryPreviewSectionProps) {
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-text">Featured Public Itineraries</h2>
            <p className="text-sm text-text-muted">
              Browse community trip plans and clone any itinerary into your personal workspace.
            </p>
          </div>
          <Link href="/itineraries/explore">
            <Button variant="outline" size="sm">
              Browse all
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {itineraries.length === 0 ? (
          <EmptyState
            title="No public itineraries published yet"
            description="Be the first traveler to share a day-by-day route and budget plan."
            action={
              <Link href="/itineraries/explore">
                <Button variant="primary" size="sm">
                  Explore Itineraries
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {itineraries.map((it) => (
              <Link key={it.id} href={`/itineraries/public/${it.id}`} className="group block">
                <Card className="flex h-full flex-col justify-between transition-shadow group-hover:shadow-md">
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Badge variant="primary">
                        <Compass className="h-3 w-3" />
                        {it.daysCount} {it.daysCount === 1 ? 'day' : 'days'}
                      </Badge>
                      {it.displayCurrency && (
                        <Badge variant="neutral">{it.displayCurrency}</Badge>
                      )}
                    </div>
                    <CardTitle className="line-clamp-2 group-hover:text-primary">{it.title}</CardTitle>
                    <CardDescription className="line-clamp-3">
                      {it.description || 'Day-by-day travel route with activities and budgeting.'}
                    </CardDescription>
                  </CardHeader>
                  {it.authorName && (
                    <p className="text-xs font-medium text-text-subtle">By {it.authorName}</p>
                  )}
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-text">Latest Travel Stories</h2>
            <p className="text-sm text-text-muted">
              Guides, destination tips, and curated experiences shared by Passportly travelers.
            </p>
          </div>
          <Link href="/blog">
            <Button variant="outline" size="sm">
              View blog
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {posts.length === 0 ? (
          <EmptyState
            title="No stories published yet"
            description="Check out the travel blog or sign in to publish your first trip guide."
            icon={<BookOpen className="h-6 w-6" />}
            action={
              <Link href="/blog">
                <Button variant="primary" size="sm">
                  Go to Blog
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.id}`} className="group block">
                <Card className="flex h-full flex-col justify-between transition-shadow group-hover:shadow-md">
                  <CardHeader>
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="accent">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                    <CardTitle className="line-clamp-2 group-hover:text-primary">{post.title}</CardTitle>
                    {post.excerpt && (
                      <CardDescription className="line-clamp-3">{post.excerpt}</CardDescription>
                    )}
                  </CardHeader>
                  <div className="flex items-center justify-between text-xs text-text-subtle">
                    <span>{post.authorName || 'Passportly Traveler'}</span>
                    <span>
                      {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {countries.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-text">Supported Countries & Currencies</h2>
            <p className="text-sm text-text-muted">
              Quick jump into hotels across seeded reference destinations.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {countries.map((country) => (
              <Link
                key={country.id}
                href={`/hotels?search=${encodeURIComponent(country.name)}`}
                className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
              >
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-text">{country.name}</p>
                    <p className="text-xs text-text-subtle">{country.continent || country.code}</p>
                  </div>
                </div>
                <Badge variant="neutral">{country.currencyCode}</Badge>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
