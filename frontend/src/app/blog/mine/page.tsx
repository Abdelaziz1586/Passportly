import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { MyBlogPostsWorkspace } from '@/components/blog/mine';
import { PageLoading } from '@/components/ui';
import { blogServerApi } from '@/lib/api/blog-server';
import { PaginatedResponse } from '@/types/api';
import { BlogPostItem } from '@/types/blog';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Blog Posts & Drafts',
  description: 'Manage your Passportly blog drafts and published travel stories.',
};

export default async function MyBlogPostsPage() {
  let initialPosts: PaginatedResponse<BlogPostItem> | null = null;
  try {
    initialPosts = await blogServerApi.listMyPosts({
      page: 1,
      limit: 12,
      sortBy: 'updatedAt',
      sortOrder: 'desc',
    });
  } catch {
    initialPosts = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <Suspense fallback={<PageLoading message="Loading your blog posts..." />}>
        <MyBlogPostsWorkspace initialPosts={initialPosts} />
      </Suspense>
    </RequireAuth>
  );
}
