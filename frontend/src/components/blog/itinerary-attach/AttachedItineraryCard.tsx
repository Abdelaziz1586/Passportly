'use client';

import Link from 'next/link';
import * as React from 'react';
import { ArrowRight, Calendar, Compass, Copy, User as UserIcon } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, SkeletonCard } from '@/components/ui';
import { blogApi, formatBlogDate } from '@/lib/api/blog';
import { getErrorMessage } from '@/lib/api/client';
import { PublicItineraryDetailSummary } from '@/types/blog';

export interface AttachedItineraryCardProps {
  itineraryId: string;
  initialSummary?: PublicItineraryDetailSummary;
  className?: string;
}

export function AttachedItineraryCard({
  itineraryId,
  initialSummary,
  className = '',
}: AttachedItineraryCardProps) {
  const [summary, setSummary] = React.useState<PublicItineraryDetailSummary | null>(
    initialSummary ?? null,
  );
  const [loading, setLoading] = React.useState(!initialSummary);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const loadSummary = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await blogApi.getPublicItinerarySummary(itineraryId);
      setSummary(data);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to load attached itinerary details.'));
    } finally {
      setLoading(false);
    }
  }, [itineraryId]);

  React.useEffect(() => {
    if (initialSummary && initialSummary.id === itineraryId) {
      setSummary(initialSummary);
      setLoading(false);
      return;
    }
    void loadSummary();
  }, [initialSummary, itineraryId, loadSummary]);

  const targetHref = `/itineraries/public/${encodeURIComponent(itineraryId)}`;

  if (loading) {
    return <SkeletonCard lines={3} />;
  }

  if (errorMessage || !summary) {
    return (
      <Card className={`border-primary/25 bg-primary-soft/40 space-y-3 ${className}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-text">Attached Public Itinerary</p>
              <p className="text-xs text-text-muted">Open the full itinerary route directly.</p>
            </div>
          </div>
          <Link href={targetHref}>
            <Button variant="primary" size="sm">
              View Itinerary
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <ErrorBanner
          title="Could Not Load Preview"
          message={errorMessage}
          onRetry={() => void loadSummary()}
        />
      </Card>
    );
  }

  const startLabel = formatBlogDate(summary.startDate);

  return (
    <Card className={`border-primary/25 bg-primary-soft/40 ${className}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">
              <Compass className="h-3 w-3" />
              Attached Itinerary
            </Badge>
            <Badge variant="neutral">
              {summary.daysCount} {summary.daysCount === 1 ? 'day' : 'days'}
            </Badge>
            {summary.displayCurrency && (
              <Badge variant="info">{summary.displayCurrency}</Badge>
            )}
          </div>

          <h3 className="text-base font-bold text-text sm:text-lg">
            <Link href={targetHref} className="hover:text-primary">
              {summary.title}
            </Link>
          </h3>

          {summary.description && (
            <p className="line-clamp-2 text-sm text-text-muted">{summary.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-text-subtle">
            {summary.authorName && (
              <span className="inline-flex items-center gap-1">
                <UserIcon className="h-3.5 w-3.5" />
                By {summary.authorName}
              </span>
            )}
            {startLabel && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Starts {startLabel}
              </span>
            )}
            {typeof summary.cloneCount === 'number' && (
              <span className="inline-flex items-center gap-1">
                <Copy className="h-3.5 w-3.5" />
                {summary.cloneCount} clones
              </span>
            )}
          </div>
        </div>

        <Link href={targetHref} className="shrink-0">
          <Button variant="primary" size="md">
            View Itinerary
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}
