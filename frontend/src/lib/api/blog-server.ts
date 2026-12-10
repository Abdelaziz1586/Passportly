import { serverApiFetch } from '@/lib/api/server';
import { PaginatedResponse } from '@/types/api';
import {
  AuthorPostsQuery,
  AuthorProfileResponse,
  BlogPostDetail,
  BlogPostItem,
  ListMyPostsQuery,
  ListPostsByTagQuery,
  ListPostsQuery,
  TagPostsResponse,
} from '@/types/blog';

export const blogServerApi = {
  listPosts(query?: ListPostsQuery): Promise<PaginatedResponse<BlogPostItem>> {
    return serverApiFetch<PaginatedResponse<BlogPostItem>>('/posts', {
      query: query ? { ...query } : undefined,
    });
  },

  getPostsByTag(tag: string, query?: ListPostsByTagQuery): Promise<TagPostsResponse> {
    return serverApiFetch<TagPostsResponse>(`/tags/${encodeURIComponent(tag)}/posts`, {
      query: query ? { ...query } : undefined,
    });
  },

  getPublishedPost(id: string, revalidate = 60): Promise<BlogPostDetail> {
    return serverApiFetch<BlogPostDetail>(`/posts/${encodeURIComponent(id)}`, {
      revalidate,
      withAuthCookies: false,
    });
  },

  getPostWithAuth(id: string): Promise<BlogPostDetail> {
    return serverApiFetch<BlogPostDetail>(`/posts/${encodeURIComponent(id)}`, {
      withAuthCookies: true,
    });
  },

  getAuthorProfile(
    authorId: string,
    query?: AuthorPostsQuery,
    revalidate = 60,
  ): Promise<AuthorProfileResponse> {
    return serverApiFetch<AuthorProfileResponse>(`/authors/${encodeURIComponent(authorId)}`, {
      query: query ? { ...query } : undefined,
      revalidate,
      withAuthCookies: false,
    });
  },

  listMyPosts(query?: ListMyPostsQuery): Promise<PaginatedResponse<BlogPostItem>> {
    return serverApiFetch<PaginatedResponse<BlogPostItem>>('/posts/mine', {
      query: query ? { ...query } : undefined,
      withAuthCookies: true,
    });
  },
};
