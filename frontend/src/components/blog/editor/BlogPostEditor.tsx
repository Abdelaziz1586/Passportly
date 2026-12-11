'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import {
  ArrowLeft,
  Eye,
  Globe,
  ImagePlus,
  Plus,
  Save,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import { ItineraryAttachmentPanel } from '@/components/blog/itinerary-attach';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  Alert,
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
  PageLoading,
  Textarea,
  useToast,
} from '@/components/ui';
import { getPostStatusVariant } from '@/config/theme';
import { blogApi, getAuthorId } from '@/lib/api/blog';
import { getErrorMessage, resolveAssetUrl } from '@/lib/api/client';
import { BlogMediaItem, BlogPostDetail } from '@/types/blog';
import { PostStatus } from '@/types/enums';

export interface BlogPostEditorProps {
  mode: 'create' | 'edit';
  postId?: string;
  initialPost?: BlogPostDetail | null;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TAGS = 20;

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
}

function normalizeTagSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function BlogPostEditor({ mode, postId, initialPost }: BlogPostEditorProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loadingPost, setLoadingPost] = React.useState(mode === 'edit' && !initialPost);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [title, setTitle] = React.useState(initialPost?.title ?? '');
  const [excerpt, setExcerpt] = React.useState(initialPost?.excerpt ?? '');
  const [content, setContent] = React.useState(initialPost?.content ?? '');
  const [status, setStatus] = React.useState<PostStatus>(
    initialPost?.status ?? PostStatus.DRAFT,
  );
  const [tags, setTags] = React.useState<string[]>(initialPost?.tags ?? []);
  const [tagInput, setTagInput] = React.useState('');
  const [tagError, setTagError] = React.useState<string | null>(null);

  const [images, setImages] = React.useState<BlogMediaItem[]>(initialPost?.images ?? []);
  const [queuedFiles, setQueuedFiles] = React.useState<QueuedFile[]>([]);
  const [imageError, setImageError] = React.useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = React.useState(false);

  const [deleteImageTarget, setDeleteImageTarget] = React.useState<BlogMediaItem | null>(null);
  const [deletingImage, setDeletingImage] = React.useState(false);

  const [savingTarget, setSavingTarget] = React.useState<PostStatus | null>(null);
  const saving = savingTarget !== null;
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [authorMismatch, setAuthorMismatch] = React.useState(false);
  const [attachedItinerary, setAttachedItinerary] = React.useState<string | null>(
    initialPost?.attachedItinerary ?? null,
  );

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const queuedFilesRef = React.useRef<QueuedFile[]>([]);

  React.useEffect(() => {
    queuedFilesRef.current = queuedFiles;
  }, [queuedFiles]);

  React.useEffect(() => {
    return () => {
      for (const item of queuedFilesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  React.useEffect(() => {
    if (mode !== 'edit' || !postId) return;

    if (initialPost) {
      if (user && getAuthorId(initialPost.author) !== user.id) {
        setAuthorMismatch(true);
      }
      return;
    }

    let cancelled = false;
    const fetchPost = async () => {
      setLoadingPost(true);
      setLoadError(null);
      try {
        const loaded = await blogApi.getPost(postId);
        if (cancelled) return;
        if (user && getAuthorId(loaded.author) !== user.id) {
          setAuthorMismatch(true);
          return;
        }
        setTitle(loaded.title);
        setExcerpt(loaded.excerpt ?? '');
        setContent(loaded.content);
        setStatus(loaded.status);
        setTags(loaded.tags ?? []);
        setImages(loaded.images ?? []);
        setAttachedItinerary(loaded.attachedItinerary ?? null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(getErrorMessage(err, 'Unable to load blog post for editing.'));
        }
      } finally {
        if (!cancelled) {
          setLoadingPost(false);
        }
      }
    };

    void fetchPost();
    return () => {
      cancelled = true;
    };
  }, [initialPost, mode, postId, user]);

  const handleAddTag = (rawValue?: string) => {
    setTagError(null);
    const source = (rawValue ?? tagInput).trim();
    if (!source) return;

    const pieces = source.split(',').map((part) => part.trim()).filter(Boolean);
    if (pieces.length === 0) return;

    const nextTags = [...tags];
    for (const piece of pieces) {
      if (piece.length > 50) {
        setTagError('Each tag must not exceed 50 characters.');
        return;
      }
      const slug = normalizeTagSlug(piece);
      if (!slug) {
        setTagError('Tags must contain at least one letter or number.');
        return;
      }
      if (nextTags.includes(slug)) {
        continue;
      }
      if (nextTags.length >= MAX_TAGS) {
        setTagError(`A post can have at most ${MAX_TAGS} tags.`);
        return;
      }
      nextTags.push(slug);
    }

    setTags(nextTags);
    setTagInput('');
  };

  const handleRemoveTag = (slugToRemove: string) => {
    setTags((prev) => prev.filter((item) => item !== slugToRemove));
    setTagError(null);
  };

  const validateImageFile = (file: File): string | null => {
    const mime = file.type.toLowerCase();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
      return `"${file.name}" is not a supported image format. Please choose JPEG, PNG, GIF, or WebP.`;
    }
    if (file.size === 0) {
      return `"${file.name}" is empty.`;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return `"${file.name}" exceeds the 5 MB image size limit.`;
    }
    return null;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationErr = validateImageFile(file);
    if (validationErr) {
      setImageError(validationErr);
      return;
    }

    if (mode === 'create' || !postId) {
      const previewUrl = URL.createObjectURL(file);
      setQueuedFiles((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, file, previewUrl },
      ]);
      toast({
        variant: 'info',
        title: 'Image queued',
        description: `"${file.name}" will upload automatically when you save your post.`,
      });
      return;
    }

    setUploadingImage(true);
    try {
      const res = await blogApi.uploadPostImage(postId, file);
      setImages(res.images);
      toast({
        variant: 'success',
        title: 'Image uploaded',
        description: 'Your validated image has been attached to this post.',
      });
    } catch (err) {
      setImageError(getErrorMessage(err, 'Failed to upload image.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveQueuedFile = (queuedId: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === queuedId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== queuedId);
    });
  };

  const handleConfirmDeleteImage = async () => {
    if (!postId || !deleteImageTarget?.id) return;
    setDeletingImage(true);
    try {
      const res = await blogApi.deletePostImage(postId, deleteImageTarget.id);
      setImages(res.images);
      setDeleteImageTarget(null);
      toast({
        variant: 'info',
        title: 'Image removed',
        description: 'The image has been deleted from your post.',
      });
    } catch (err) {
      toast({
        variant: 'danger',
        title: 'Failed to remove image',
        description: getErrorMessage(err),
      });
    } finally {
      setDeletingImage(false);
    }
  };

  const handleSubmit = async (targetStatus: PostStatus) => {
    setSubmitError(null);

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    const trimmedExcerpt = excerpt.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      setSubmitError('Title must be between 3 and 200 characters.');
      return;
    }
    if (trimmedContent.length < 10 || trimmedContent.length > 50000) {
      setSubmitError('Content must be between 10 and 50,000 characters.');
      return;
    }
    if (trimmedExcerpt.length > 500) {
      setSubmitError('Excerpt must not exceed 500 characters.');
      return;
    }

    setSavingTarget(targetStatus);
    try {
      if (mode === 'create') {
        const created = await blogApi.createPost({
          title: trimmedTitle,
          content: trimmedContent,
          excerpt: trimmedExcerpt || undefined,
          status: targetStatus,
          tags,
        });

        let failedUploads = 0;
        for (const item of queuedFiles) {
          try {
            await blogApi.uploadPostImage(created.id, item.file);
          } catch {
            failedUploads += 1;
          }
        }

        toast({
          variant: failedUploads > 0 ? 'info' : 'success',
          title:
            targetStatus === PostStatus.PUBLISHED ? 'Story published!' : 'Draft saved!',
          description:
            failedUploads > 0
              ? `Post saved, but ${failedUploads} queued image(s) failed to upload. You can retry on the edit page.`
              : targetStatus === PostStatus.PUBLISHED
                ? 'Your travel story is now live on the blog.'
                : 'Your draft is saved in My Posts.',
        });

        await fetch('/api/revalidate/blog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ postId: created.id, authorId: user?.id }),
        }).catch(() => undefined);

        router.push(
          targetStatus === PostStatus.PUBLISHED && failedUploads === 0
            ? `/blog/${created.id}`
            : `/blog/${created.id}/edit`,
        );
        router.refresh();
      } else if (postId) {
        const updated = await blogApi.updatePost(postId, {
          title: trimmedTitle,
          content: trimmedContent,
          excerpt: trimmedExcerpt,
          status: targetStatus,
          tags,
        });
        setStatus(updated.status);
        await fetch('/api/revalidate/blog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ postId: updated.id, authorId: user?.id }),
        }).catch(() => undefined);
        toast({
          variant: 'success',
          title:
            targetStatus === PostStatus.PUBLISHED ? 'Changes published!' : 'Draft updated!',
          description: 'Your blog post changes have been saved.',
        });
        router.push(
          targetStatus === PostStatus.PUBLISHED ? `/blog/${updated.id}` : '/blog/mine',
        );
        router.refresh();
      }
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Unable to save blog post.'));
    } finally {
      setSavingTarget(null);
    }
  };

  const isAuthorMismatch =
    authorMismatch ||
    Boolean(mode === 'edit' && user && initialPost && getAuthorId(initialPost.author) !== user.id);

  if (loadingPost) {
    return <PageLoading message="Loading blog post editor..." />;
  }

  if (isAuthorMismatch) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <ErrorBanner
          title="Access Restricted"
          message="You can only edit blog posts authored by your account."
        />
        <Link href="/blog/mine">
          <Button variant="outline">Back to My Posts</Button>
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <ErrorBanner title="Could Not Load Post" message={loadError} />
        <Link href="/blog/mine">
          <Button variant="outline">Back to My Posts</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/blog/mine"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Posts
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-text sm:text-3xl">
              {mode === 'create' ? 'Write a Travel Story' : 'Edit Travel Story'}
            </h1>
            <Badge variant={getPostStatusVariant(status)}>{status}</Badge>
          </div>
        </div>

        {mode === 'edit' && postId && status === PostStatus.PUBLISHED && (
          <Link href={`/blog/${postId}`}>
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4" />
              View Published Post
            </Button>
          </Link>
        )}
      </div>

      <ErrorBanner title="Could Not Save Story" message={submitError} />

      <Card className="space-y-5">
        <CardHeader className="mb-0">
          <CardTitle>Story Content</CardTitle>
          <CardDescription>
            Craft your guide, choose tags for discovery, and save as a draft or publish live.
          </CardDescription>
        </CardHeader>

        <Input
          label="Title"
          required
          placeholder="e.g. 7 Days in Cairo & Luxor: Complete Travel Guide"
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          hint={`${title.trim().length}/200 characters (minimum 3)`}
        />

        <Textarea
          label="Short Excerpt (Optional)"
          placeholder="Brief summary shown on blog cards and search results..."
          rows={2}
          maxLength={500}
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          hint={`${excerpt.trim().length}/500 characters`}
        />

        <Textarea
          label="Article Body"
          required
          placeholder="Share your itinerary highlights, hidden gems, costs, and practical travel advice..."
          rows={12}
          maxLength={50000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          hint={`${content.trim().length}/50,000 characters (minimum 10)`}
        />

        <div className="space-y-2 rounded-xl border border-border bg-surface-muted/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-text">Publication Status</p>
              <p className="text-xs text-text-muted">
                Drafts are private to your account; published stories appear on the public blog.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={status === PostStatus.DRAFT ? 'primary' : 'outline'}
                onClick={() => setStatus(PostStatus.DRAFT)}
              >
                Draft
              </Button>
              <Button
                type="button"
                size="sm"
                variant={status === PostStatus.PUBLISHED ? 'primary' : 'outline'}
                onClick={() => setStatus(PostStatus.PUBLISHED)}
              >
                <Globe className="h-3.5 w-3.5" />
                Published
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <TagIcon className="h-4 w-4 text-accent" />
            Tags ({tags.length}/{MAX_TAGS})
          </CardTitle>
          <CardDescription>
            Add destination or topic tags (normalized to URL slugs) to help travelers find your story.
          </CardDescription>
        </CardHeader>

        <ErrorBanner title="Invalid Tag" message={tagError} />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Add Tag"
              placeholder="Type a tag and press Enter (e.g. Egypt, Budget Travel)"
              maxLength={50}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
            />
          </div>
          <Button type="button" variant="outline" onClick={() => handleAddTag()}>
            <Plus className="h-4 w-4" />
            Add Tag
          </Button>
        </div>

        {tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((slug) => (
              <Badge key={slug} variant="accent">
                #{slug}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(slug)}
                  aria-label={`Remove tag ${slug}`}
                  className="ml-1 hover:opacity-75 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-xs text-text-subtle">No tags added yet.</p>
        )}
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <ImagePlus className="h-4 w-4 text-primary" />
              Post Images
            </CardTitle>
            <CardDescription>
              Upload JPEG, PNG, GIF, or WebP photos (up to 5 MB each).
            </CardDescription>
          </CardHeader>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              isLoading={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" />
              {mode === 'create' ? 'Queue Image' : 'Upload Image'}
            </Button>
          </div>
        </div>

        <ErrorBanner title="Image Validation Error" message={imageError} />

        {mode === 'create' && queuedFiles.length > 0 && (
          <Alert variant="info" title="Images Ready to Upload">
            These validated images will be uploaded automatically after your post is created.
          </Alert>
        )}

        {images.length === 0 && queuedFiles.length === 0 ? (
          <EmptyState
            title="No images attached"
            description="Add travel photos to showcase your story on the blog."
            icon={<ImagePlus className="h-6 w-6" />}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image, idx) => {
              const url = resolveAssetUrl(image.url);
              if (!url) return null;
              return (
                <div
                  key={image.id || `${image.filename}-${idx}`}
                  className="overflow-hidden rounded-xl border border-border bg-surface-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={image.filename}
                    className="h-40 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 bg-surface px-3 py-2 text-xs">
                    <span className="truncate font-medium text-text-muted">
                      {image.filename}
                    </span>
                    {image.id && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-danger hover:bg-danger-soft"
                        onClick={() => setDeleteImageTarget(image)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}

            {queuedFiles.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-dashed border-primary/50 bg-primary-soft/30"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-40 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 bg-surface px-3 py-2 text-xs">
                  <span className="truncate font-medium text-text-muted">
                    {item.file.name} (queued)
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-danger hover:bg-danger-soft"
                    onClick={() => handleRemoveQueuedFile(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {mode === 'edit' && postId ? (
        <ItineraryAttachmentPanel
          postId={postId}
          initialItineraryId={attachedItinerary}
          onAttachedChange={setAttachedItinerary}
        />
      ) : (
        <Alert variant="info" title="Attach a Public Itinerary">
          Save this story as a draft (or publish it) first to link a public trip itinerary from your account or the community.
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm">
        <Link href="/blog/mine">
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="secondary"
            isLoading={savingTarget === PostStatus.DRAFT}
            disabled={saving}
            onClick={() => void handleSubmit(PostStatus.DRAFT)}
          >
            <Save className="h-4 w-4" />
            Save as Draft
          </Button>
          <Button
            type="button"
            variant="primary"
            isLoading={savingTarget === PostStatus.PUBLISHED}
            disabled={saving}
            onClick={() => void handleSubmit(PostStatus.PUBLISHED)}
          >
            <Globe className="h-4 w-4" />
            {mode === 'create' ? 'Publish Story' : 'Save & Publish'}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteImageTarget)}
        onClose={() => setDeleteImageTarget(null)}
        onConfirm={handleConfirmDeleteImage}
        title="Delete Post Image"
        description={`Remove "${deleteImageTarget?.filename || 'this image'}" from your blog post? This cannot be undone.`}
        confirmLabel="Delete Image"
        variant="danger"
        isLoading={deletingImage}
      />
    </div>
  );
}
