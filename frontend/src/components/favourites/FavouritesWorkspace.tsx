'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Building2,
  Compass,
  Plane,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Pagination,
  SkeletonCard,
  useToast,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api/client';
import { favouritesApi } from '@/lib/api/favourites';
import { FavouriteTargetType } from '@/types/enums';
import type { FavouriteItem, PaginatedFavouritesResponse } from '@/types/favourites';

const FILTER_TABS: Array<{ value: '' | FavouriteTargetType; label: string }> = [
  { value: '', label: 'All Saved' },
  { value: FavouriteTargetType.HOTEL, label: 'Hotels' },
  { value: FavouriteTargetType.FLIGHT, label: 'Flights' },
  { value: FavouriteTargetType.ITINERARY, label: 'Itineraries' },
  { value: FavouriteTargetType.BLOG_POST, label: 'Stories' },
];

function getTypeMeta(type: FavouriteTargetType) {
  switch (type) {
    case FavouriteTargetType.HOTEL:
      return { label: 'Hotel', icon: Building2 };
    case FavouriteTargetType.FLIGHT:
      return { label: 'Flight', icon: Plane };
    case FavouriteTargetType.ITINERARY:
      return { label: 'Itinerary', icon: Compass };
    case FavouriteTargetType.BLOG_POST:
      return { label: 'Blog Story', icon: BookOpen };
  }
}

export interface FavouritesWorkspaceProps {
  initialData?: PaginatedFavouritesResponse | null;
}

export function FavouritesWorkspace({ initialData }: FavouritesWorkspaceProps) {
  const { toast } = useToast();

  const [targetType, setTargetType] = React.useState<'' | FavouriteTargetType>('');
  const [page, setPage] = React.useState(initialData?.page ?? 1);
  const [items, setItems] = React.useState<FavouriteItem[]>(initialData?.data ?? []);
  const [total, setTotal] = React.useState(initialData?.total ?? 0);
  const [totalPages, setTotalPages] = React.useState(initialData?.totalPages ?? 1);
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);
  const [removingKey, setRemovingKey] = React.useState<string | null>(null);

  const loadFavourites = React.useCallback(
    async (nextPage: number, nextType: '' | FavouriteTargetType) => {
      setLoading(true);
      setError(null);
      try {
        const res = await favouritesApi.list({
          page: nextPage,
          limit: 12,
          ...(nextType ? { targetType: nextType } : {}),
        });
        setItems(res.data);
        setTotal(res.total);
        setTotalPages(res.totalPages || 1);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load your saved favourites.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (!initialData) {
      void loadFavourites(1, '');
    }
  }, [initialData, loadFavourites]);

  const handleFilterChange = (nextType: '' | FavouriteTargetType) => {
    setTargetType(nextType);
    setPage(1);
    void loadFavourites(1, nextType);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    void loadFavourites(nextPage, targetType);
  };

  const handleRemove = async (item: FavouriteItem) => {
    const key = `${item.targetType}:${item.targetId}`;
    setRemovingKey(key);
    try {
      await favouritesApi.remove(item.targetType, item.targetId);
      setItems((prev) =>
        prev.filter(
          (entry) =>
            !(entry.targetType === item.targetType && entry.targetId === item.targetId),
        ),
      );
      setTotal((prev) => Math.max(0, prev - 1));
      toast({
        variant: 'info',
        title: 'Removed from saved items',
        description: `"${item.title}" was removed from your favourites.`,
      });
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Could not remove saved item',
        description: getErrorMessage(err),
      });
    } finally {
      setRemovingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Bookmark className="h-4 w-4" />
            Personal Shortlist
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Saved Favourites
          </h1>
          <p className="text-sm text-text-muted">
            Quick access to hotels, flights, public itineraries, and travel stories you bookmarked.
          </p>
        </div>
        <Badge variant="primary">
          {total} saved {total === 1 ? 'item' : 'items'}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value || 'ALL'}
            type="button"
            onClick={() => handleFilterChange(tab.value)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              targetType === tab.value
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-surface text-text-muted hover:bg-surface-muted hover:text-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ErrorBanner
        title="Could not load saved favourites"
        message={error}
        onRetry={() => void loadFavourites(page, targetType)}
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved favourites yet"
          description={
            targetType
              ? 'You have no saved items in this category yet.'
              : 'Bookmark hotels, flights, public itineraries, or travel stories to build your shortlist.'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/hotels">
                <Button variant="primary" size="sm">
                  Explore Hotels
                </Button>
              </Link>
              <Link href="/flights">
                <Button variant="outline" size="sm">
                  Search Flights
                </Button>
              </Link>
              <Link href="/itineraries/explore">
                <Button variant="outline" size="sm">
                  Public Itineraries
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const meta = getTypeMeta(item.targetType);
              const Icon = meta.icon;
              const key = `${item.targetType}:${item.targetId}`;
              return (
                <Card key={item.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary" className="self-start">
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </Badge>
                      {item.badge && <Badge variant="neutral">{item.badge}</Badge>}
                    </div>
                    <h2 className="line-clamp-2 text-lg font-semibold text-text">{item.title}</h2>
                    {item.subtitle && (
                      <p className="line-clamp-2 text-sm text-text-muted">{item.subtitle}</p>
                    )}
                    {!item.isAvailable && (
                      <Badge variant="warning" className="self-start">
                        No longer available
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                    >
                      <span>{item.isAvailable ? 'View details' : 'Browse category'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      isLoading={removingKey === key}
                      className="text-danger hover:bg-danger-soft"
                      onClick={() => void handleRemove(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}
