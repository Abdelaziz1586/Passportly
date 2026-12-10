import type { Metadata } from 'next';
import { BlogListingView } from '@/components/blog/listing/BlogListingView';
import { blogServerApi } from '@/lib/api/blog-server';
import { getErrorMessage } from '@/lib/api/client';
import { BlogPostItem, BlogPostSortBy, BlogTagSummary } from '@/types/blog';

export const dynamic = 'force-dynamic';

const VALID_SORT_FIELDS: BlogPostSortBy[] = [
  'publishedAt',
  'createdAt',
  'updatedAt',
  'likesCount',
  'commentsCount',
  'title',
];

function safeDecode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function firstParam(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  const decoded = safeDecode(tag);
  return {
    title: `#${decoded} — Travel Blog Tag`,
    description: `Explore published travel stories and guides tagged #${decoded} on Passportly.`,
  };
}

export default async function BlogTagPage({
  params,
  searchParams,
}: {
  params: Promise<{ tag: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tag } = await params;
  const decodedTag = safeDecode(tag);
  const query = await searchParams;

  const rawSortBy = firstParam(query.sortBy) as BlogPostSortBy;
  const sortBy: BlogPostSortBy = VALID_SORT_FIELDS.includes(rawSortBy)
    ? rawSortBy
    : 'publishedAt';
  const sortOrder = firstParam(query.sortOrder) === 'asc' ? 'asc' : 'desc';
  const parsedPage = Number.parseInt(firstParam(query.page) || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let posts: BlogPostItem[] = [];
  let total = 0;
  let totalPages = 0;
  let tagSummary: BlogTagSummary = {
    name: decodedTag,
    slug: decodedTag.toLowerCase(),
  };
  let errorMessage: string | null = null;

  try {
    const result = await blogServerApi.getPostsByTag(decodedTag, {
      sortBy,
      sortOrder,
      page,
      limit: 12,
    });
    posts = result.data;
    total = result.total;
    totalPages = result.totalPages;
    tagSummary = result.tag;
  } catch (err) {
    errorMessage = getErrorMessage(err, `Could not load stories tagged #${decodedTag}.`);
  }

  return (
    <BlogListingView
      title={`Stories tagged #${tagSummary.name}`}
      subtitle={`Browse published traveler guides categorized under #${tagSummary.slug}.`}
      basePath={`/blog/tags/${encodeURIComponent(tagSummary.slug || decodedTag)}`}
      posts={posts}
      total={total}
      page={page}
      totalPages={totalPages}
      sortBy={sortBy}
      sortOrder={sortOrder}
      tagSummary={tagSummary}
      errorMessage={errorMessage}
      showSearchBar={false}
    />
  );
}
