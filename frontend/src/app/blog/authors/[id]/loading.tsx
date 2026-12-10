import { SkeletonCard } from '@/components/ui';

export default function BlogAuthorLoading() {
  return (
    <div className="space-y-8">
      <div className="h-5 w-36 animate-pulse rounded bg-surface-muted" />
      <SkeletonCard lines={4} />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <SkeletonCard key={idx} lines={4} />
        ))}
      </div>
    </div>
  );
}
