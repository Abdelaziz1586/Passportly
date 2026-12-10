import { PaginatedResponse, PaginationParams } from '@/types/api';
import { ItineraryVisibility, PostStatus } from '@/types/enums';

export interface BlogMediaItem {
  id?: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface BlogAuthorSummary {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  bio?: string;
}

export interface BlogPostItem {
  id: string;
  author: BlogAuthorSummary | string;
  title: string;
  slug?: string;
  content: string;
  excerpt?: string;
  status: PostStatus;
  isHidden: boolean;
  tags: string[];
  tagRefs: string[];
  images: BlogMediaItem[];
  likesCount: number;
  commentsCount: number;
  attachedItinerary?: string | null;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogCommentItem {
  id: string;
  post: string;
  author: BlogAuthorSummary | string;
  content: string;
  isHidden: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogPostDetail extends BlogPostItem {
  comments: BlogCommentItem[];
}

export interface BlogTagSummary {
  id?: string;
  name: string;
  slug: string;
  usageCount?: number;
}

export interface TagPostsResponse extends PaginatedResponse<BlogPostItem> {
  tag: BlogTagSummary;
}

export interface PublicAuthorProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl?: string;
  bio?: string;
  createdAt?: string;
}

export interface AuthorProfileResponse {
  author: PublicAuthorProfile;
  posts: PaginatedResponse<BlogPostItem>;
}

export interface PostLikeResponse {
  message: string;
  postId: string;
  liked: boolean;
  likesCount: number;
}

export interface UploadPostImageResponse {
  image: BlogMediaItem;
  images: BlogMediaItem[];
}

export interface DeletePostImageResponse {
  message: string;
  postId: string;
  imageId: string;
  images: BlogMediaItem[];
}

export interface DeleteBlogPostResponse {
  message: string;
  id: string;
}

export interface DeleteCommentResponse {
  message: string;
  id: string;
  postId: string;
}

export type BlogPostSortBy =
  | 'publishedAt'
  | 'createdAt'
  | 'updatedAt'
  | 'likesCount'
  | 'commentsCount'
  | 'title';

export interface ListPostsQuery extends PaginationParams {
  search?: string;
  tag?: string;
  author?: string;
  sortBy?: BlogPostSortBy;
}

export interface ListMyPostsQuery extends PaginationParams {
  status?: PostStatus;
  sortBy?: BlogPostSortBy;
}

export interface ListPostsByTagQuery extends PaginationParams {
  sortBy?: BlogPostSortBy;
}

export interface AuthorPostsQuery extends PaginationParams {
  sortBy?: BlogPostSortBy;
}

export interface CreatePostPayload {
  title: string;
  content: string;
  excerpt?: string;
  status?: PostStatus;
  tags?: string[];
}

export interface UpdatePostPayload {
  title?: string;
  content?: string;
  excerpt?: string;
  status?: PostStatus;
  tags?: string[];
}

export interface ItineraryOptionSummary {
  id: string;
  title: string;
  description?: string;
  visibility: ItineraryVisibility;
  startDate?: string;
  displayCurrency?: string;
  daysCount: number;
  authorName?: string;
}

export interface PublicItineraryDetailSummary {
  id: string;
  title: string;
  description?: string;
  startDate?: string;
  displayCurrency?: string;
  daysCount: number;
  cloneCount?: number;
  authorName?: string;
}
