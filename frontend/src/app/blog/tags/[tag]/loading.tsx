import { SkeletonCard } from '@/components/ui';

export default function BlogTagLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-5 w-40 animate-pulse rounded bg-surface-muted" />
        <div className="h-8 w-64 animate-pulse rounded-lg bg-surface-muted" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <SkeletonCard key={idx} lines={4} />
        ))}
      </div>
    </div>
  );
}
