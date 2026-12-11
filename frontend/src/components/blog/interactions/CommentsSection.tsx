'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Check, Edit3, MessageSquare, Send, Trash2, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { ReportContentSlot } from '@/components/slots/ReportContentSlot';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Textarea,
  useToast,
} from '@/components/ui';
import { blogApi, formatBlogDate, getAuthorDisplay } from '@/lib/api/blog';
import { getErrorMessage, resolveAssetUrl } from '@/lib/api/client';
import { BlogCommentItem } from '@/types/blog';
import { ReportTargetType, Role } from '@/types/enums';

export interface CommentsSectionProps {
  postId: string;
  initialComments: BlogCommentItem[];
  initialCommentsCount: number;
}

const MAX_COMMENT_LENGTH = 2000;

export function CommentsSection({
  postId,
  initialComments,
  initialCommentsCount,
}: CommentsSectionProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  const [comments, setComments] = React.useState<BlogCommentItem[]>(initialComments);
  const [commentsCount, setCommentsCount] = React.useState<number>(initialCommentsCount);

  React.useEffect(() => {
    setComments(initialComments);
    setCommentsCount(initialCommentsCount);
  }, [initialComments, initialCommentsCount]);

  const revalidatePost = () => {
    void fetch('/api/revalidate/blog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId }),
    })
      .then(() => router.refresh())
      .catch(() => undefined);
  };
  const [newContent, setNewContent] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingContent, setEditingContent] = React.useState('');
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = React.useState<BlogCommentItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const canComment = isAuthenticated && user?.role === Role.REGISTERED_USER;

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmed = newContent.trim();
    if (!trimmed) {
      setFormError('Please enter a comment before submitting.');
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setFormError(`Comment must not exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      const created = await blogApi.addComment(postId, trimmed);
      const hydrated: BlogCommentItem = {
        ...created,
        author:
          typeof created.author === 'string' && user
            ? {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                avatarUrl: user.avatarUrl,
              }
            : created.author,
      };
      setComments((prev) => [...prev, hydrated]);
      setCommentsCount((prev) => prev + 1);
      setNewContent('');
      revalidatePost();
      toast({
        variant: 'success',
        title: 'Comment posted',
        description: 'Your comment has been added to the discussion.',
      });
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not submit your comment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = (comment: BlogCommentItem) => {
    setEditingId(comment.id);
    setEditingContent(comment.content);
    setEditError(null);
  };

  const handleSaveEdit = async (commentId: string) => {
    setEditError(null);
    const trimmed = editingContent.trim();
    if (!trimmed) {
      setEditError('Comment content cannot be empty.');
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setEditError(`Comment must not exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await blogApi.updateComment(commentId, trimmed);
      setComments((prev) =>
        prev.map((item) =>
          item.id === commentId
            ? {
                ...item,
                content: updated.content,
                updatedAt: updated.updatedAt,
              }
            : item,
        ),
      );
      setEditingId(null);
      setEditingContent('');
      revalidatePost();
      toast({
        variant: 'success',
        title: 'Comment updated',
        description: 'Your changes have been saved.',
      });
    } catch (err) {
      setEditError(getErrorMessage(err, 'Unable to update comment.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await blogApi.deleteComment(deleteTarget.id);
      setComments((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setCommentsCount((prev) => Math.max(0, prev - 1));
      setDeleteTarget(null);
      revalidatePost();
      toast({
        variant: 'info',
        title: 'Comment deleted',
        description: 'The comment has been permanently removed.',
      });
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Failed to delete comment',
        description: getErrorMessage(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="comments-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-primary" />
          <h2 id="comments-heading" className="text-xl font-bold text-text">
            Community Discussion
          </h2>
          <Badge variant="primary">{commentsCount}</Badge>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
        ) : canComment ? (
          <form onSubmit={handleAddComment} className="space-y-3">
            <ErrorBanner title="Could Not Post Comment" message={formError} />
            <Textarea
              label="Add a comment"
              placeholder="Share your thoughts, tips, or questions about this trip..."
              rows={3}
              maxLength={MAX_COMMENT_LENGTH}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              hint={`${newContent.trim().length}/${MAX_COMMENT_LENGTH} characters`}
            />
            <div className="flex justify-end">
              <Button type="submit" variant="primary" isLoading={submitting}>
                <Send className="h-4 w-4" />
                Post Comment
              </Button>
            </div>
          </form>
        ) : isAuthenticated ? (
          <p className="text-sm text-text-muted">
            Commenting is restricted to registered traveler accounts.
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-muted">
              Sign in to join the conversation and share feedback with the author.
            </p>
            <Link href={`/login?redirect=${encodeURIComponent(`/blog/${postId}`)}`}>
              <Button variant="primary" size="sm">
                Sign in to comment
              </Button>
            </Link>
          </div>
        )}
      </Card>

      {comments.length === 0 ? (
        <EmptyState
          title="No comments yet"
          description="Be the first traveler to comment on this story."
          icon={<MessageSquare className="h-6 w-6" />}
        />
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const author = getAuthorDisplay(comment.author);
            const authorAvatar = resolveAssetUrl(author.avatarUrl);
            const dateLabel = formatBlogDate(comment.createdAt);
            const isOwner = Boolean(user && user.id === author.id);
            const canDelete = Boolean(isOwner || user?.role === Role.ADMIN);
            const isEditing = editingId === comment.id;

            return (
              <Card key={comment.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Link
                      href={`/blog/authors/${encodeURIComponent(author.id)}`}
                      className="inline-flex items-center gap-2.5 group"
                    >
                      {authorAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={authorAvatar}
                          alt={author.fullName}
                          className="h-8 w-8 rounded-full border border-border object-cover"
                        />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                          {author.initials || <UserIcon className="h-4 w-4" />}
                        </span>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-text group-hover:text-primary">
                          {author.fullName}
                        </p>
                        {dateLabel && (
                          <p className="text-xs text-text-subtle">{dateLabel}</p>
                        )}
                      </div>
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {isOwner && !isEditing && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditing(comment)}
                        aria-label="Edit comment"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    )}

                    {canDelete && !isEditing && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(comment)}
                        className="text-danger hover:bg-danger-soft"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    )}

                    <ReportContentSlot
                      targetType={ReportTargetType.COMMENT}
                      targetId={comment.id}
                      label="Report"
                    />
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3">
                    <ErrorBanner title="Could Not Save Comment" message={editError} />
                    <Textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      rows={3}
                      maxLength={MAX_COMMENT_LENGTH}
                      hint={`${editingContent.trim().length}/${MAX_COMMENT_LENGTH} characters`}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={savingEdit}
                        onClick={() => {
                          setEditingId(null);
                          setEditError(null);
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        isLoading={savingEdit}
                        onClick={() => void handleSaveEdit(comment.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">
                    {comment.content}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Comment"
        description="Are you sure you want to delete this comment? This action cannot be undone."
        confirmLabel="Delete Comment"
        variant="danger"
        isLoading={deleting}
      />
    </section>
  );
}
