import Link from 'next/link';
import { BookOpen, Calendar, Heart, MessageSquare, User as UserIcon } from 'lucide-react';
import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { formatBlogDate, getAuthorDisplay } from '@/lib/api/blog';
import { resolveAssetUrl } from '@/lib/api/client';
import { BlogPostItem } from '@/types/blog';

export interface BlogPostCardProps {
  post: BlogPostItem;
}

export function BlogPostCard({ post }: BlogPostCardProps) {
  const author = getAuthorDisplay(post.author);
  const coverUrl = post.images[0] ? resolveAssetUrl(post.images[0].url) : undefined;
  const authorAvatar = resolveAssetUrl(author.avatarUrl);
  const dateLabel = formatBlogDate(post.publishedAt || post.createdAt);

  return (
    <Card padded={false} className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <Link href={`/blog/${post.id}`} className="group block aspect-video w-full overflow-hidden bg-surface-muted">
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
                  <Badge variant="accent" className="transition-opacity hover:opacity-85">
                    #{tag}
                  </Badge>
                </Link>
              ))}
              {post.tags.length > 3 && (
                <Badge variant="neutral">+{post.tags.length - 3}</Badge>
              )}
            </div>
          )}

          <CardHeader className="mb-3">
            <Link href={`/blog/${post.id}`} className="group">
              <CardTitle className="line-clamp-2 transition-colors group-hover:text-primary">
                {post.title}
              </CardTitle>
            </Link>
            <CardDescription className="line-clamp-3">
              {post.excerpt || post.content}
            </CardDescription>
          </CardHeader>
        </div>

        <div className="space-y-3 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-2 text-xs text-text-subtle">
            <Link
              href={`/blog/authors/${encodeURIComponent(author.id)}`}
              className="inline-flex min-w-0 items-center gap-2 font-medium text-text-muted transition-colors hover:text-primary"
            >
              {authorAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={authorAvatar}
                  alt={author.fullName}
                  className="h-6 w-6 shrink-0 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[10px] font-bold text-primary">
                  {author.initials || <UserIcon className="h-3 w-3" />}
                </span>
              )}
              <span className="truncate">{author.fullName}</span>
            </Link>

            {dateLabel && (
              <span className="inline-flex shrink-0 items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {dateLabel}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-text-muted">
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

            <Link
              href={`/blog/${post.id}`}
              className="font-semibold text-primary hover:underline underline-offset-2"
            >
              Read story
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
