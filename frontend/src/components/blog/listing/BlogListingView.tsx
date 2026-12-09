import Link from 'next/link';
import { ArrowLeft, BookOpen, Tag } from 'lucide-react';
import { BlogListControls } from '@/components/blog/listing/BlogListControls';
import { BlogPostCard } from '@/components/blog/listing/BlogPostCard';
import { Badge, Button, EmptyState, ErrorBanner } from '@/components/ui';
import { BlogPostItem, BlogPostSortBy, BlogTagSummary } from '@/types/blog';

export interface BlogListingViewProps {
  title: string;
  subtitle: string;
  basePath: string;
  posts: BlogPostItem[];
  total: number;
  page: number;
  totalPages: number;
  sortBy: BlogPostSortBy;
  sortOrder: 'asc' | 'desc';
  search?: string;
  tag?: string;
  author?: string;
  tagSummary?: BlogTagSummary;
  errorMessage?: string | null;
  showSearchBar?: boolean;
}

export function BlogListingView({
  title,
  subtitle,
  basePath,
  posts,
  total,
  page,
  totalPages,
  sortBy,
  sortOrder,
  search,
  tag,
  author,
  tagSummary,
  errorMessage,
  showSearchBar = true,
}: BlogListingViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          {tagSummary && (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline underline-offset-2"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Travel Stories
              </Link>
              <Badge variant="accent">
                <Tag className="h-3 w-3" />
                #{tagSummary.slug}
              </Badge>
              {typeof tagSummary.usageCount === 'number' && (
                <Badge variant="neutral">{tagSummary.usageCount} tagged</Badge>
              )}
            </div>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">{title}</h1>
          <p className="text-sm text-text-muted">{subtitle}</p>
        </div>

        <Badge variant="primary" className="self-start sm:self-auto">
          <BookOpen className="h-3.5 w-3.5" />
          {total} {total === 1 ? 'story' : 'stories'}
        </Badge>
      </div>

      <BlogListControls
        basePath={basePath}
        search={search}
        tag={tag}
        author={author}
        sortBy={sortBy}
        sortOrder={sortOrder}
        page={page}
        totalPages={totalPages}
        total={total}
        showSearchBar={showSearchBar}
      />

      {errorMessage ? (
        <ErrorBanner title="Unable to Load Stories" message={errorMessage} />
      ) : posts.length === 0 ? (
        <EmptyState
          title={tagSummary ? `No published posts tagged #${tagSummary.slug}` : 'No matching stories found'}
          description={
            search || tag || author
              ? 'Try clearing or adjusting your search keywords and filters.'
              : 'Be the first traveler to share a travel guide or destination story.'
          }
          icon={<BookOpen className="h-6 w-6" />}
          action={
            <Link href={tagSummary ? '/blog' : '/blog/new'}>
              <Button variant="primary" size="sm">
                {tagSummary ? 'Browse All Posts' : 'Write a Story'}
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <BlogPostCard key={post.id} post={post} />
            ))}
          </div>

          <BlogListControls
            basePath={basePath}
            search={search}
            tag={tag}
            author={author}
            sortBy={sortBy}
            sortOrder={sortOrder}
            page={page}
            totalPages={totalPages}
            total={total}
            showSearchBar={showSearchBar}
            showPagination
          />
        </>
      )}
    </div>
  );
}
