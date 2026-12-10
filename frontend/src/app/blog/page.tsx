import type { Metadata } from 'next';
import { BlogListingView } from '@/components/blog/listing/BlogListingView';
import { BRAND } from '@/config/theme';
import { blogServerApi } from '@/lib/api/blog-server';
import { getErrorMessage } from '@/lib/api/client';
import { BlogPostItem, BlogPostSortBy } from '@/types/blog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Travel Blog & Community Stories',
  description: `Browse destination guides, itinerary stories, and traveler tips shared by the ${BRAND.name} community.`,
};

const VALID_SORT_FIELDS: BlogPostSortBy[] = [
  'publishedAt',
  'createdAt',
  'updatedAt',
  'likesCount',
  'commentsCount',
  'title',
];

function firstParam(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

export default async function BlogListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = firstParam(params.search).trim();
  const tag = firstParam(params.tag).trim();
  const author = firstParam(params.author).trim();
  const rawSortBy = firstParam(params.sortBy) as BlogPostSortBy;
  const sortBy: BlogPostSortBy = VALID_SORT_FIELDS.includes(rawSortBy)
    ? rawSortBy
    : 'publishedAt';
  const sortOrder = firstParam(params.sortOrder) === 'asc' ? 'asc' : 'desc';
  const parsedPage = Number.parseInt(firstParam(params.page) || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let posts: BlogPostItem[] = [];
  let total = 0;
  let totalPages = 0;
  let errorMessage: string | null = null;

  try {
    const result = await blogServerApi.listPosts({
      search: search || undefined,
      tag: tag || undefined,
      author: author || undefined,
      sortBy,
      sortOrder,
      page,
      limit: 12,
    });
    posts = result.data;
    total = result.total;
    totalPages = result.totalPages;
  } catch (err) {
    errorMessage = getErrorMessage(err, 'Could not fetch published blog posts right now.');
  }

  return (
    <BlogListingView
      title="Travel Blog & Stories"
      subtitle="Destination guides, insider travel tips, and community trip diaries."
      basePath="/blog"
      posts={posts}
      total={total}
      page={page}
      totalPages={totalPages}
      sortBy={sortBy}
      sortOrder={sortOrder}
      search={search}
      tag={tag}
      author={author}
      errorMessage={errorMessage}
    />
  );
}
