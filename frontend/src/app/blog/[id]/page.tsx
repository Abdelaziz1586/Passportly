import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Tag, User as UserIcon } from 'lucide-react';
import {
  CommentsSection,
  LikeButton,
  PostGallery,
} from '@/components/blog/interactions';
import { AttachedItineraryCard } from '@/components/blog/itinerary-attach';
import { FavouriteButton } from '@/components/favourites/FavouriteButton';
import { ReportContentSlot } from '@/components/slots/ReportContentSlot';
import { Badge, Card, ErrorBanner } from '@/components/ui';
import { BRAND } from '@/config/theme';
import { formatBlogDate, getAuthorDisplay } from '@/lib/api/blog';
import { blogServerApi } from '@/lib/api/blog-server';
import { ApiError, getErrorMessage, resolveAssetUrl } from '@/lib/api/client';
import { BlogPostDetail } from '@/types/blog';
import { FavouriteTargetType, ReportTargetType } from '@/types/enums';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const post = await blogServerApi.getPublishedPost(id, 60);
    return {
      title: post.title,
      description:
        post.excerpt ||
        post.content.slice(0, 160) ||
        `Travel story on ${BRAND.name}.`,
    };
  } catch (err) {
    if (err instanceof ApiError && (err.statusCode === 404 || err.statusCode === 400)) {
      return {
        title: 'Story Not Found',
      };
    }
    return {
      title: 'Travel Story',
      description: `Read community travel stories on ${BRAND.name}.`,
    };
  }
}

export default async function BlogPostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let post: BlogPostDetail | null = null;
  let errorMessage: string | null = null;

  try {
    post = await blogServerApi.getPublishedPost(id, 60);
  } catch (err) {
    if (err instanceof ApiError && (err.statusCode === 404 || err.statusCode === 400)) {
      notFound();
    }
    errorMessage = getErrorMessage(err, 'Unable to load this travel story right now.');
  }

  if (errorMessage || !post) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Travel Blog
        </Link>
        <ErrorBanner
          title="Could Not Load Blog Post"
          message={errorMessage || 'Blog post unavailable.'}
        />
      </div>
    );
  }

  const author = getAuthorDisplay(post.author);
  const authorAvatar = resolveAssetUrl(author.avatarUrl);
  const publishedDate = formatBlogDate(post.publishedAt || post.createdAt);

  return (
    <article className="mx-auto max-w-4xl space-y-8">
      <div>
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Travel Blog
        </Link>
      </div>

      <Card className="space-y-6">
        <header className="space-y-4">
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Link key={tag} href={`/blog/tags/${encodeURIComponent(tag)}`}>
                  <Badge variant="accent" className="transition-opacity hover:opacity-85">
                    <Tag className="h-3 w-3" />
                    #{tag}
                  </Badge>
                </Link>
              ))}
            </div>
          )}

          <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-base leading-relaxed text-text-muted">{post.excerpt}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
            <Link
              href={`/blog/authors/${encodeURIComponent(author.id)}`}
              className="group flex items-center gap-3"
            >
              {authorAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={authorAvatar}
                  alt={author.fullName}
                  className="h-11 w-11 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                  {author.initials || <UserIcon className="h-5 w-5" />}
                </span>
              )}
              <div>
                <p className="text-sm font-semibold text-text group-hover:text-primary">
                  {author.fullName}
                </p>
                {publishedDate && (
                  <p className="inline-flex items-center gap-1 text-xs text-text-subtle">
                    <Calendar className="h-3.5 w-3.5" />
                    Published {publishedDate}
                  </p>
                )}
              </div>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <LikeButton postId={post.id} initialLikesCount={post.likesCount} />
              <FavouriteButton
                targetType={FavouriteTargetType.BLOG_POST}
                targetId={post.id}
                label="Save Story"
              />
              <ReportContentSlot
                targetType={ReportTargetType.BLOG_POST}
                targetId={post.id}
                label="Report Story"
              />
            </div>
          </div>
        </header>

        <PostGallery title={post.title} images={post.images} />

        <div className="whitespace-pre-wrap text-base leading-7 text-text">
          {post.content}
        </div>

        {post.attachedItinerary && (
          <AttachedItineraryCard itineraryId={post.attachedItinerary} />
        )}
      </Card>

      <CommentsSection
        postId={post.id}
        initialComments={post.comments}
        initialCommentsCount={post.commentsCount}
      />
    </article>
  );
}
