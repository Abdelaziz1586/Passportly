import { apiFetch } from '@/lib/api/client';
import {
  AuthorPostsQuery,
  AuthorProfileResponse,
  BlogAuthorSummary,
  BlogCommentItem,
  BlogPostDetail,
  BlogPostItem,
  CreatePostPayload,
  DeleteBlogPostResponse,
  DeleteCommentResponse,
  DeletePostImageResponse,
  ItineraryOptionSummary,
  ListMyPostsQuery,
  ListPostsByTagQuery,
  ListPostsQuery,
  PostLikeResponse,
  PublicItineraryDetailSummary,
  TagPostsResponse,
  UpdatePostPayload,
  UploadPostImageResponse,
} from '@/types/blog';
import { PaginatedResponse } from '@/types/api';
import { ItineraryVisibility } from '@/types/enums';

interface RawItineraryRecord {
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  visibility?: ItineraryVisibility;
  startDate?: string;
  displayCurrency?: string;
  days?: unknown[];
  daysCount?: number;
  cloneCount?: number;
  user?: { firstName?: string; lastName?: string } | string;
}

interface RawMyItinerariesResponse {
  items?: RawItineraryRecord[];
  data?: RawItineraryRecord[];
}

interface RawPublicItineraryResponse {
  itinerary?: RawItineraryRecord;
  days?: unknown[];
  daysCount?: number;
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  startDate?: string;
  displayCurrency?: string;
  cloneCount?: number;
  user?: { firstName?: string; lastName?: string } | string;
}

function normalizeAuthorName(
  user?: { firstName?: string; lastName?: string } | string,
): string | undefined {
  if (!user || typeof user === 'string') return undefined;
  const full = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  return full || undefined;
}

function normalizeItineraryOption(raw: RawItineraryRecord): ItineraryOptionSummary | null {
  const id = raw.id || raw._id || '';
  if (!id) return null;
  return {
    id,
    title: raw.title || 'Untitled Itinerary',
    description: raw.description,
    visibility: raw.visibility ?? ItineraryVisibility.PUBLIC,
    startDate: raw.startDate,
    displayCurrency: raw.displayCurrency,
    daysCount: Array.isArray(raw.days) ? raw.days.length : (raw.daysCount ?? 0),
    authorName: normalizeAuthorName(raw.user),
  };
}

export function getAuthorId(author: BlogAuthorSummary | string): string {
  return typeof author === 'string' ? author : author.id;
}

export function getAuthorDisplay(author: BlogAuthorSummary | string): {
  id: string;
  fullName: string;
  initials: string;
  avatarUrl?: string;
  bio?: string;
} {
  if (typeof author === 'string') {
    return {
      id: author,
      fullName: 'Passportly Traveler',
      initials: 'PT',
    };
  }
  const fullName = `${author.firstName} ${author.lastName}`.trim() || 'Passportly Traveler';
  const initials =
    `${author.firstName?.charAt(0) ?? ''}${author.lastName?.charAt(0) ?? ''}`.toUpperCase() || 'PT';
  return {
    id: author.id,
    fullName,
    initials,
    avatarUrl: author.avatarUrl,
    bio: author.bio,
  };
}

export function formatBlogDate(dateStr?: string): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export const blogApi = {
  listPosts(query?: ListPostsQuery): Promise<PaginatedResponse<BlogPostItem>> {
    return apiFetch<PaginatedResponse<BlogPostItem>>('/posts', {
      method: 'GET',
      query: query ? { ...query } : undefined,
    });
  },

  listMyPosts(query?: ListMyPostsQuery): Promise<PaginatedResponse<BlogPostItem>> {
    return apiFetch<PaginatedResponse<BlogPostItem>>('/posts/mine', {
      method: 'GET',
      query: query ? { ...query } : undefined,
    });
  },

  getPost(id: string): Promise<BlogPostDetail> {
    return apiFetch<BlogPostDetail>(`/posts/${encodeURIComponent(id)}`, {
      method: 'GET',
    });
  },

  createPost(payload: CreatePostPayload): Promise<BlogPostItem> {
    return apiFetch<BlogPostItem>('/posts', {
      method: 'POST',
      body: payload,
    });
  },

  updatePost(id: string, payload: UpdatePostPayload): Promise<BlogPostItem> {
    return apiFetch<BlogPostItem>(`/posts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deletePost(id: string): Promise<DeleteBlogPostResponse> {
    return apiFetch<DeleteBlogPostResponse>(`/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  likePost(id: string): Promise<PostLikeResponse> {
    return apiFetch<PostLikeResponse>(`/posts/${encodeURIComponent(id)}/like`, {
      method: 'POST',
    });
  },

  unlikePost(id: string): Promise<PostLikeResponse> {
    return apiFetch<PostLikeResponse>(`/posts/${encodeURIComponent(id)}/like`, {
      method: 'DELETE',
    });
  },

  addComment(postId: string, content: string): Promise<BlogCommentItem> {
    return apiFetch<BlogCommentItem>(`/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: { content },
    });
  },

  updateComment(commentId: string, content: string): Promise<BlogCommentItem> {
    return apiFetch<BlogCommentItem>(`/comments/${encodeURIComponent(commentId)}`, {
      method: 'PATCH',
      body: { content },
    });
  },

  deleteComment(commentId: string): Promise<DeleteCommentResponse> {
    return apiFetch<DeleteCommentResponse>(`/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
    });
  },

  uploadPostImage(postId: string, file: File): Promise<UploadPostImageResponse> {
    const formData = new FormData();
    formData.append('image', file);
    return apiFetch<UploadPostImageResponse>(`/posts/${encodeURIComponent(postId)}/images`, {
      method: 'POST',
      body: formData,
    });
  },

  deletePostImage(postId: string, imageId: string): Promise<DeletePostImageResponse> {
    return apiFetch<DeletePostImageResponse>(
      `/posts/${encodeURIComponent(postId)}/images/${encodeURIComponent(imageId)}`,
      {
        method: 'DELETE',
      },
    );
  },

  getPostsByTag(tag: string, query?: ListPostsByTagQuery): Promise<TagPostsResponse> {
    return apiFetch<TagPostsResponse>(`/tags/${encodeURIComponent(tag)}/posts`, {
      method: 'GET',
      query: query ? { ...query } : undefined,
    });
  },

  getAuthorProfile(authorId: string, query?: AuthorPostsQuery): Promise<AuthorProfileResponse> {
    return apiFetch<AuthorProfileResponse>(`/authors/${encodeURIComponent(authorId)}`, {
      method: 'GET',
      query: query ? { ...query } : undefined,
    });
  },

  attachItinerary(postId: string, itineraryId: string | null): Promise<BlogPostItem> {
    return apiFetch<BlogPostItem>(`/posts/${encodeURIComponent(postId)}/itinerary`, {
      method: 'PATCH',
      body: { itineraryId },
    });
  },

  async listMyPublicItineraries(search?: string): Promise<ItineraryOptionSummary[]> {
    const res = await apiFetch<RawMyItinerariesResponse>('/itineraries', {
      method: 'GET',
      query: {
        visibility: ItineraryVisibility.PUBLIC,
        limit: 50,
        search: search?.trim() || undefined,
      },
    });
    const rows = Array.isArray(res.items) ? res.items : Array.isArray(res.data) ? res.data : [];
    return rows
      .map(normalizeItineraryOption)
      .filter((item): item is ItineraryOptionSummary => item !== null);
  },

  async listPublicItineraries(search?: string): Promise<ItineraryOptionSummary[]> {
    const res = await apiFetch<RawMyItinerariesResponse>('/itineraries/public/search', {
      method: 'GET',
      query: {
        limit: 20,
        search: search?.trim() || undefined,
      },
    });
    const rows = Array.isArray(res.items) ? res.items : Array.isArray(res.data) ? res.data : [];
    return rows
      .map(normalizeItineraryOption)
      .filter((item): item is ItineraryOptionSummary => item !== null);
  },

  async getPublicItinerarySummary(itineraryId: string): Promise<PublicItineraryDetailSummary> {
    const raw = await apiFetch<RawPublicItineraryResponse>(
      `/itineraries/public/${encodeURIComponent(itineraryId)}`,
      { method: 'GET' },
    );
    const record = raw.itinerary ?? raw;
    const daysSource = Array.isArray(raw.days)
      ? raw.days
      : Array.isArray(record.days)
        ? record.days
        : [];
    return {
      id: record.id || record._id || itineraryId,
      title: record.title || 'Public Travel Itinerary',
      description: record.description,
      startDate: record.startDate,
      displayCurrency: record.displayCurrency,
      daysCount: daysSource.length || record.daysCount || 0,
      cloneCount: record.cloneCount,
      authorName: normalizeAuthorName(record.user),
    };
  },
};
