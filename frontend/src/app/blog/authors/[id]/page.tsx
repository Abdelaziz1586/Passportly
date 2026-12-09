import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AuthorProfileView } from '@/components/blog/author';
import { ErrorBanner } from '@/components/ui';
import { BRAND } from '@/config/theme';
import { blogServerApi } from '@/lib/api/blog-server';
import { ApiError, getErrorMessage } from '@/lib/api/client';
import { AuthorProfileResponse } from '@/types/blog';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const profile = await blogServerApi.getAuthorProfile(id, { page: 1, limit: 12 }, 60);
    return {
      title: `${profile.author.fullName} — Travel Author`,
      description:
        profile.author.bio ||
        `Read ${profile.posts.total} published travel stories by ${profile.author.fullName} on ${BRAND.name}.`,
    };
  } catch (err) {
    if (err instanceof ApiError && (err.statusCode === 404 || err.statusCode === 400)) {
      return {
        title: 'Author Not Found',
      };
    }
    return {
      title: 'Travel Author',
      description: `Discover travel writers and community guides on ${BRAND.name}.`,
    };
  }
}

export default async function BlogAuthorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data: AuthorProfileResponse | null = null;
  let errorMessage: string | null = null;

  try {
    data = await blogServerApi.getAuthorProfile(id, { page: 1, limit: 12 }, 60);
  } catch (err) {
    if (err instanceof ApiError && (err.statusCode === 404 || err.statusCode === 400)) {
      notFound();
    }
    errorMessage = getErrorMessage(err, 'Unable to load author profile right now.');
  }

  if (errorMessage || !data) {
    return (
      <div className="space-y-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Travel Blog
        </Link>
        <ErrorBanner
          title="Could Not Load Author Profile"
          message={errorMessage || 'Author profile unavailable.'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Travel Blog
        </Link>
      </div>
      <AuthorProfileView author={data.author} initialPosts={data.posts} />
    </div>
  );
}
