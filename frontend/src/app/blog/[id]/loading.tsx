import { SkeletonCard } from '@/components/ui';

export default function BlogPostDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="h-5 w-36 animate-pulse rounded bg-surface-muted" />
      <SkeletonCard lines={8} />
      <SkeletonCard lines={4} />
    </div>
  );
}
