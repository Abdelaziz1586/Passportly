'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  ArrowDownUp,
  BookOpen,
  Calendar,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Heart,
  MessageSquare,
  PenSquare,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Pagination,
  Select,
  SkeletonCard,
  useToast,
} from '@/components/ui';
import { getPostStatusVariant } from '@/config/theme';
import { blogApi, formatBlogDate } from '@/lib/api/blog';
import { getErrorMessage, resolveAssetUrl } from '@/lib/api/client';
import { PaginatedResponse } from '@/types/api';
import { BlogPostItem, BlogPostSortBy } from '@/types/blog';
import { PostStatus } from '@/types/enums';

export interface MyBlogPostsWorkspaceProps {
  initialPosts?: PaginatedResponse<BlogPostItem> | null;
}

type StatusFilter = 'ALL' | PostStatus;

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'All Stories' },
  { id: PostStatus.DRAFT, label: 'Drafts' },
  { id: PostStatus.PUBLISHED, label: 'Published' },
];

const SORT_OPTIONS: { value: BlogPostSortBy; label: string }[] = [
  { value: 'updatedAt', label: 'Last Updated' },
  { value: 'createdAt', label: 'Created Date' },
  { value: 'publishedAt', label: 'Published Date' },
  { value: 'likesCount', label: 'Most Liked' },
  { value: 'title', label: 'Title' },
];

export function MyBlogPostsWorkspace({ initialPosts }: MyBlogPostsWorkspaceProps) {
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('ALL');
  const [sortBy, setSortBy] = React.useState<BlogPostSortBy>('updatedAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
  const [page, setPage] = React.useState(initialPosts?.page ?? 1);

  const [postsData, setPostsData] = React.useState<PaginatedResponse<BlogPostItem>>(
    initialPosts ?? {
      data: [],
      total: 0,
      page: 1,
      limit: 12,
      totalPages: 0,
    },
  );
  const [loading, setLoading] = React.useState(!initialPosts);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BlogPostItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const hasInitialFetchedRef = React.useRef(Boolean(initialPosts));

  const loadPosts = React.useCallback(
    async (
      nextStatus: StatusFilter,
      nextPage: number,
      nextSortBy: BlogPostSortBy,
      nextSortOrder: 'asc' | 'desc',
    ) => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await blogApi.listMyPosts({
          status: nextStatus === 'ALL' ? undefined : nextStatus,
          page: nextPage,
          limit: 12,
          sortBy: nextSortBy,
          sortOrder: nextSortOrder,
        });
        setPostsData(res);
        setPage(res.page);
      } catch (err) {
        setErrorMessage(getErrorMessage(err, 'Unable to load your blog posts.'));
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  React.useEffect(() => {
    if (hasInitialFetchedRef.current) {
      hasInitialFetchedRef.current = false;
      return;
    }
    void loadPosts(statusFilter, 1, sortBy, sortOrder);
  }, [loadPosts, sortBy, sortOrder, statusFilter]);

  const handleTabChange = (nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus);
    void loadPosts(nextStatus, 1, sortBy, sortOrder);
  };

  const handleToggleStatus = async (post: BlogPostItem) => {
    const nextStatus =
      post.status === PostStatus.PUBLISHED ? PostStatus.DRAFT : PostStatus.PUBLISHED;
    setTogglingId(post.id);
    try {
      const updated = await blogApi.updatePost(post.id, { status: nextStatus });
      toast({
        variant: 'success',
        title: nextStatus === PostStatus.PUBLISHED ? 'Post published' : 'Moved to drafts',
        description:
          nextStatus === PostStatus.PUBLISHED
            ? `"${updated.title}" is now visible to everyone on the blog.`
            : `"${updated.title}" has been moved back to your drafts.`,
      });
      if (statusFilter !== 'ALL' && statusFilter !== nextStatus) {
        void loadPosts(statusFilter, 1, sortBy, sortOrder);
      } else {
        setPostsData((prev) => ({
          ...prev,
          data: prev.data.map((item) => (item.id === post.id ? { ...item, ...updated } : item)),
        }));
      }
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Status update failed',
        description: getErrorMessage(err),
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await blogApi.deletePost(deleteTarget.id);
      toast({
        variant: 'info',
        title: 'Blog post deleted',
        description: `"${deleteTarget.title}" and its comments and likes were deleted.`,
      });
      setDeleteTarget(null);
      const nextPage = postsData.data.length === 1 && page > 1 ? page - 1 : page;
      void loadPosts(statusFilter, nextPage, sortBy, sortOrder);
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Could not delete post',
        description: getErrorMessage(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  const draftPosts = postsData.data.filter((p) => p.status === PostStatus.DRAFT);
  const publishedPosts = postsData.data.filter((p) => p.status === PostStatus.PUBLISHED);

  const renderPostCard = (post: BlogPostItem) => {
    const coverUrl = post.images[0] ? resolveAssetUrl(post.images[0].url) : undefined;
    const updatedLabel = formatBlogDate(post.updatedAt || post.createdAt);
    const publishedLabel = formatBlogDate(post.publishedAt);
    const isToggling = togglingId === post.id;

    return (
      <Card key={post.id} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-1 gap-4">
          <div className="hidden h-24 w-32 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted sm:block">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl} alt={post.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-primary-soft/60 text-primary">
                <FileText className="h-6 w-6 opacity-75" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={getPostStatusVariant(post.status)}>{post.status}</Badge>
              {post.isHidden && <Badge variant="danger">Hidden by moderation</Badge>}
              {post.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="accent">
                  #{tag}
                </Badge>
              ))}
            </div>

            <h2 className="text-lg font-semibold text-text">
              {post.status === PostStatus.PUBLISHED ? (
                <Link href={`/blog/${post.id}`} className="hover:text-primary">
                  {post.title}
                </Link>
              ) : (
                <Link href={`/blog/${post.id}/edit`} className="hover:text-primary">
                  {post.title}
                </Link>
              )}
            </h2>

            <p className="line-clamp-2 text-sm text-text-muted">
              {post.excerpt || post.content}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-text-subtle">
              {updatedLabel && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Updated {updatedLabel}
                </span>
              )}
              {publishedLabel && <span>Published {publishedLabel}</span>}
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 text-accent" />
                {post.likesCount}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5 text-primary" />
                {post.commentsCount}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            {post.status === PostStatus.PUBLISHED && !post.isHidden && (
              <Link href={`/blog/${post.id}`}>
                <Button variant="outline" size="sm">
                  <Eye className="h-3.5 w-3.5" />
                  View
                </Button>
              </Link>
            )}

            <Link href={`/blog/${post.id}/edit`}>
              <Button variant="outline" size="sm">
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Button>
            </Link>

            <Button
              type="button"
              variant={post.status === PostStatus.PUBLISHED ? 'secondary' : 'primary'}
              size="sm"
              isLoading={isToggling}
              onClick={() => void handleToggleStatus(post)}
            >
              {post.status === PostStatus.PUBLISHED ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Unpublish
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5" />
                  Publish
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setDeleteTarget(post)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl">My Blog Posts & Drafts</h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your unpublished drafts, publish stories, edit content, or clean up older posts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/blog">
            <Button variant="outline" size="md">
              <BookOpen className="h-4 w-4" />
              Public Blog
            </Button>
          </Link>
          <Link href="/blog/new">
            <Button variant="primary" size="md">
              <PenSquare className="h-4 w-4" />
              New Story
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter posts by status">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab.id)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-surface-muted text-text-muted hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="w-44">
            <Select
              label="Sort By"
              value={sortBy}
              onChange={(e) => {
                const next = e.target.value as BlogPostSortBy;
                setSortBy(next);
                void loadPosts(statusFilter, 1, next, sortOrder);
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
              void loadPosts(statusFilter, 1, sortBy, nextOrder);
            }}
          >
            <ArrowDownUp className="h-4 w-4" />
            {sortOrder === 'desc' ? 'Desc' : 'Asc'}
          </Button>
        </div>
      </div>

      <ErrorBanner
        title="Could Not Load Your Posts"
        message={errorMessage}
        onRetry={() => void loadPosts(statusFilter, page, sortBy, sortOrder)}
      />

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={3} />
          ))}
        </div>
      ) : postsData.data.length === 0 ? (
        <EmptyState
          title={
            statusFilter === PostStatus.DRAFT
              ? 'No drafts saved'
              : statusFilter === PostStatus.PUBLISHED
                ? 'No published stories yet'
                : 'You have not created any blog posts yet'
          }
          description="Start writing a travel guide as a draft or publish your latest trip story."
          icon={<PenSquare className="h-6 w-6" />}
          action={
            <Link href="/blog/new">
              <Button variant="primary" size="sm">
                Create Your First Story
              </Button>
            </Link>
          }
        />
      ) : statusFilter === 'ALL' ? (
        <div className="space-y-8">
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-text">Drafts</h2>
              <Badge variant="warning">{draftPosts.length}</Badge>
            </div>
            {draftPosts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm text-text-muted">
                No drafts on this page.
              </p>
            ) : (
              <div className="space-y-3">{draftPosts.map(renderPostCard)}</div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-text">Published</h2>
              <Badge variant="success">{publishedPosts.length}</Badge>
            </div>
            {publishedPosts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm text-text-muted">
                No published stories on this page.
              </p>
            ) : (
              <div className="space-y-3">{publishedPosts.map(renderPostCard)}</div>
            )}
          </section>

          <Pagination
            page={postsData.page}
            totalPages={postsData.totalPages}
            total={postsData.total}
            onPageChange={(nextPage) => void loadPosts(statusFilter, nextPage, sortBy, sortOrder)}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">{postsData.data.map(renderPostCard)}</div>
          <Pagination
            page={postsData.page}
            totalPages={postsData.totalPages}
            total={postsData.total}
            onPageChange={(nextPage) => void loadPosts(statusFilter, nextPage, sortBy, sortOrder)}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Blog Post"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title || 'this post'}"? This will also remove all its comments, likes, and uploaded images.`}
        confirmLabel="Delete Post"
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
}
