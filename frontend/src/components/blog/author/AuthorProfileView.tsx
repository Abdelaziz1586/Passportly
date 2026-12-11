'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowDownUp,
  BookOpen,
  Calendar,
  Heart,
  MessageSquare,
  User as UserIcon,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorBanner,
  Pagination,
  Select,
  SkeletonCard,
} from '@/components/ui';
import { blogApi, formatBlogDate } from '@/lib/api/blog';
import { getErrorMessage, resolveAssetUrl } from '@/lib/api/client';
import { PaginatedResponse } from '@/types/api';
import { BlogPostItem, BlogPostSortBy, PublicAuthorProfile } from '@/types/blog';

export interface AuthorProfileViewProps {
  author: PublicAuthorProfile;
  initialPosts: PaginatedResponse<BlogPostItem>;
}

const SORT_OPTIONS: { value: BlogPostSortBy; label: string }[] = [
  { value: 'publishedAt', label: 'Published Date' },
  { value: 'likesCount', label: 'Most Liked' },
  { value: 'commentsCount', label: 'Most Discussed' },
  { value: 'title', label: 'Title' },
];

export function AuthorProfileView({ author, initialPosts }: AuthorProfileViewProps) {
  const [postsData, setPostsData] = React.useState<PaginatedResponse<BlogPostItem>>(initialPosts);
  const [sortBy, setSortBy] = React.useState<BlogPostSortBy>('publishedAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const fetchPosts = React.useCallback(
    async (nextPage: number, nextSortBy: BlogPostSortBy, nextSortOrder: 'asc' | 'desc') => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await blogApi.getAuthorProfile(author.id, {
          page: nextPage,
          limit: 12,
          sortBy: nextSortBy,
          sortOrder: nextSortOrder,
        });
        setPostsData(res.posts);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load author stories.'));
      } finally {
        setLoading(false);
      }
    },
    [author.id],
  );

  const avatarUrl = resolveAssetUrl(author.avatarUrl);
  const memberSince = formatBlogDate(author.createdAt);
  const initials =
    `${author.firstName?.charAt(0) ?? ''}${author.lastName?.charAt(0) ?? ''}`.toUpperCase() || 'PT';

  return (
    <div className="space-y-8">
      <Card className="border-border-strong bg-surface">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={author.fullName}
                className="h-20 w-20 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xl font-bold text-primary">
                {initials || <UserIcon className="h-8 w-8" />}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-text sm:text-3xl">{author.fullName}</h1>
                <Badge variant="primary">
                  <BookOpen className="h-3.5 w-3.5" />
                  {postsData.total} {postsData.total === 1 ? 'story' : 'stories'}
                </Badge>
              </div>

              {memberSince && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-text-subtle">
                  <Calendar className="h-3.5 w-3.5" />
                  Passportly traveler since {memberSince}
                </p>
              )}

              <p className="max-w-2xl text-sm leading-relaxed text-text-muted">
                {author.bio || 'Travel storyteller sharing guides and experiences on Passportly.'}
              </p>
            </div>
          </div>

          <Link href={`/blog?author=${encodeURIComponent(author.id)}`} className="self-start sm:self-center">
            <Button variant="outline" size="sm">
              Search in Blog
            </Button>
          </Link>
        </div>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-text">Published Stories</h2>
            <p className="text-sm text-text-muted">
              Travel guides and trip recaps authored by {author.firstName}.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="w-44">
              <Select
                label="Sort By"
                value={sortBy}
                onChange={(e) => {
                  const next = e.target.value as BlogPostSortBy;
                  setSortBy(next);
                  void fetchPosts(1, next, sortOrder);
                }}
                options={SORT_OPTIONS}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const nextOrder = sortOrder === 'desc' ? 'asc' : 'desc';
                setSortOrder(nextOrder);
                void fetchPosts(1, sortBy, nextOrder);
              }}
            >
              <ArrowDownUp className="h-4 w-4" />
              {sortOrder === 'desc' ? 'Desc' : 'Asc'}
            </Button>
          </div>
        </div>

        <ErrorBanner
          title="Could Not Refresh Stories"
          message={errorMessage}
          onRetry={() => void fetchPosts(postsData.page, sortBy, sortOrder)}
        />

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <SkeletonCard key={idx} lines={4} />
            ))}
          </div>
        ) : postsData.data.length === 0 ? (
          <EmptyState
            title="No published stories yet"
            description={`${author.firstName} hasn't published any public stories yet.`}
            icon={<BookOpen className="h-6 w-6" />}
            action={
              <Link href="/blog">
                <Button variant="primary" size="sm">
                  Explore Travel Blog
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {postsData.data.map((post) => {
                const coverUrl = post.images[0] ? resolveAssetUrl(post.images[0].url) : undefined;
                const dateLabel = formatBlogDate(post.publishedAt || post.createdAt);
                return (
                  <Card
                    key={post.id}
                    padded={false}
                    className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md"
                  >
                    <Link
                      href={`/blog/${post.id}`}
                      className="group block aspect-video w-full overflow-hidden bg-surface-muted"
                    >
                      {coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={coverUrl}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-primary-soft/60 text-primary">
                          <BookOpen className="h-9 w-9 opacity-70" />
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        {post.tags.length > 0 && (
                          <div className="mb-3 flex flex-wrap gap-1.5">
                            {post.tags.slice(0, 3).map((tag) => (
                              <Link key={tag} href={`/blog/tags/${encodeURIComponent(tag)}`}>
                                <Badge variant="accent">#{tag}</Badge>
                              </Link>
                            ))}
                          </div>
                        )}
                        <CardHeader className="mb-3">
                          <Link href={`/blog/${post.id}`} className="group">
                            <CardTitle className="line-clamp-2 group-hover:text-primary">
                              {post.title}
                            </CardTitle>
                          </Link>
                          <CardDescription className="line-clamp-3">
                            {post.excerpt || post.content}
                          </CardDescription>
                        </CardHeader>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-text-muted">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5 text-accent" />
                            {post.likesCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5 text-primary" />
                            {post.commentsCount}
                          </span>
                        </div>
                        {dateLabel && <span className="text-text-subtle">{dateLabel}</span>}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            <Pagination
              page={postsData.page}
              totalPages={postsData.totalPages}
              total={postsData.total}
              onPageChange={(nextPage) => void fetchPosts(nextPage, sortBy, sortOrder)}
            />
          </>
        )}
      </section>
    </div>
  );
}
