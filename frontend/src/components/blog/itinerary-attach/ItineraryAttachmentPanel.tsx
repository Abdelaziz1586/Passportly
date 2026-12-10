'use client';

import Link from 'next/link';
import * as React from 'react';
import { Compass, Link2, Search, Unlink } from 'lucide-react';
import { AttachedItineraryCard } from '@/components/blog/itinerary-attach/AttachedItineraryCard';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Input,
  SkeletonCard,
  useToast,
} from '@/components/ui';
import { blogApi } from '@/lib/api/blog';
import { getErrorMessage } from '@/lib/api/client';
import { ItineraryOptionSummary } from '@/types/blog';

export interface ItineraryAttachmentPanelProps {
  postId: string;
  initialItineraryId?: string | null;
  onAttachedChange?: (nextItineraryId: string | null) => void;
}

type SourceTab = 'mine' | 'public';

export function ItineraryAttachmentPanel({
  postId,
  initialItineraryId = null,
  onAttachedChange,
}: ItineraryAttachmentPanelProps) {
  const { toast } = useToast();

  const [attachedId, setAttachedId] = React.useState<string | null>(initialItineraryId);
  const [sourceTab, setSourceTab] = React.useState<SourceTab>('mine');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [options, setOptions] = React.useState<ItineraryOptionSummary[]>([]);
  const [selectedId, setSelectedId] = React.useState<string>(initialItineraryId ?? '');

  const [loadingList, setLoadingList] = React.useState(true);
  const [listError, setListError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [confirmDetachOpen, setConfirmDetachOpen] = React.useState(false);

  React.useEffect(() => {
    setAttachedId(initialItineraryId ?? null);
    setSelectedId(initialItineraryId ?? '');
  }, [initialItineraryId]);

  const loadItineraries = React.useCallback(async (tab: SourceTab, query: string) => {
    setLoadingList(true);
    setListError(null);
    try {
      const items =
        tab === 'mine'
          ? await blogApi.listMyPublicItineraries(query)
          : await blogApi.listPublicItineraries(query);
      setOptions(items);
    } catch (err) {
      setListError(getErrorMessage(err, 'Unable to load public itineraries.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  React.useEffect(() => {
    void loadItineraries(sourceTab, '');
  }, [loadItineraries, sourceTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadItineraries(sourceTab, searchQuery);
  };

  const handleAttach = async (targetItineraryId: string) => {
    setActionError(null);
    setSaving(true);
    try {
      const updated = await blogApi.attachItinerary(postId, targetItineraryId);
      const nextId = updated.attachedItinerary ?? targetItineraryId;
      setAttachedId(nextId);
      setSelectedId(nextId ?? '');
      onAttachedChange?.(nextId);
      toast({
        variant: 'success',
        title: 'Itinerary attached',
        description: 'This public itinerary is now linked to your blog post.',
      });
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not attach itinerary to post.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDetach = async () => {
    setActionError(null);
    setSaving(true);
    try {
      await blogApi.attachItinerary(postId, null);
      setAttachedId(null);
      setSelectedId('');
      setConfirmDetachOpen(false);
      onAttachedChange?.(null);
      toast({
        variant: 'info',
        title: 'Itinerary detached',
        description: 'Removed the attached itinerary from this blog post.',
      });
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not detach itinerary from post.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-primary" />
            Attach Public Itinerary
          </CardTitle>
          <CardDescription>
            Link a public trip itinerary so readers can explore the full day-by-day route and budget.
          </CardDescription>
        </CardHeader>

        {attachedId && (
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={saving}
            onClick={() => setConfirmDetachOpen(true)}
          >
            <Unlink className="h-3.5 w-3.5" />
            Detach Itinerary
          </Button>
        )}
      </div>

      <ErrorBanner title="Attachment Error" message={actionError} />

      {attachedId && <AttachedItineraryCard itineraryId={attachedId} />}

      <div className="space-y-4 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" role="tablist" aria-label="Itinerary source">
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'mine'}
              onClick={() => {
                setSourceTab('mine');
                setSearchQuery('');
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                sourceTab === 'mine'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface-muted text-text-muted hover:text-text'
              }`}
            >
              My Public Itineraries
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'public'}
              onClick={() => {
                setSourceTab('public');
                setSearchQuery('');
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                sourceTab === 'public'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface-muted text-text-muted hover:text-text'
              }`}
            >
              Community Public Itineraries
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto">
            <div className="flex-1 sm:w-64">
              <Input
                placeholder="Search public itineraries..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline" size="md">
              <Search className="h-4 w-4" />
              Find
            </Button>
          </form>
        </div>

        <ErrorBanner
          title="Could Not Load Itineraries"
          message={listError}
          onRetry={() => void loadItineraries(sourceTab, searchQuery)}
        />

        {loadingList ? (
          <SkeletonCard lines={3} />
        ) : options.length === 0 ? (
          <EmptyState
            title={
              sourceTab === 'mine'
                ? 'No public itineraries found in your account'
                : 'No matching public itineraries found'
            }
            description={
              sourceTab === 'mine'
                ? 'Only PUBLIC itineraries can be attached to a blog post. Publish an itinerary or browse community itineraries.'
                : 'Try adjusting your search query.'
            }
            icon={<Compass className="h-6 w-6" />}
            action={
              sourceTab === 'mine' ? (
                <Link href="/itineraries">
                  <Button variant="outline" size="sm">
                    Manage My Itineraries
                  </Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-2.5">
            {options.map((it) => {
              const isCurrent = attachedId === it.id;
              const isSelected = selectedId === it.id;
              return (
                <div
                  key={it.id}
                  className={`flex flex-col gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isCurrent || isSelected
                      ? 'border-primary bg-primary-soft/35'
                      : 'border-border bg-surface hover:border-border-strong'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-text">{it.title}</p>
                      <Badge variant="neutral">
                        {it.daysCount} {it.daysCount === 1 ? 'day' : 'days'}
                      </Badge>
                      {it.displayCurrency && (
                        <Badge variant="info">{it.displayCurrency}</Badge>
                      )}
                      {isCurrent && <Badge variant="success">Attached</Badge>}
                    </div>
                    {it.description && (
                      <p className="line-clamp-1 text-xs text-text-muted">{it.description}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/itineraries/public/${encodeURIComponent(it.id)}`}
                      className="text-xs font-semibold text-primary hover:underline underline-offset-2"
                    >
                      Preview
                    </Link>
                    <Button
                      type="button"
                      variant={isCurrent ? 'outline' : 'primary'}
                      size="sm"
                      disabled={isCurrent || saving}
                      isLoading={saving && selectedId === it.id}
                      onClick={() => {
                        setSelectedId(it.id);
                        void handleAttach(it.id);
                      }}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {isCurrent ? 'Attached' : 'Attach'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDetachOpen}
        onClose={() => setConfirmDetachOpen(false)}
        onConfirm={handleConfirmDetach}
        title="Detach Itinerary"
        description="Remove the attached public itinerary from this blog post?"
        confirmLabel="Detach"
        variant="danger"
        isLoading={saving}
      />
    </Card>
  );
}
