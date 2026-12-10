import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { BlogPostEditor } from '@/components/blog/editor';
import { PageLoading } from '@/components/ui';
import { Role } from '@/types/enums';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Write a Travel Story',
  description: 'Draft or publish a new travel blog post with tags and photos on Passportly.',
};

export default function NewBlogPostPage() {
  return (
    <RequireAuth allowedRoles={[Role.REGISTERED_USER]}>
      <Suspense fallback={<PageLoading message="Preparing blog editor..." />}>
        <BlogPostEditor mode="create" />
      </Suspense>
    </RequireAuth>
  );
}
