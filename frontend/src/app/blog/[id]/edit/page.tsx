import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { BlogPostEditor } from '@/components/blog/editor';
import { PageLoading } from '@/components/ui';
import { blogServerApi } from '@/lib/api/blog-server';
import { BlogPostDetail } from '@/types/blog';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Edit Travel Story',
  description: 'Update your Passportly blog post, tags, status, and photos.',
};

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let initialPost: BlogPostDetail | null = null;
  try {
    initialPost = await blogServerApi.getPostWithAuth(id);
  } catch {
    initialPost = null;
  }

  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <Suspense fallback={<PageLoading message="Loading blog post editor..." />}>
        <BlogPostEditor mode="edit" postId={id} initialPost={initialPost} />
      </Suspense>
    </RequireAuth>
  );
}
