export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-primary border-t-transparent ${className}`}
    />
  );
}

export function PageLoading({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-text-muted">
      <Spinner className="h-7 w-7" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse rounded-xl border border-border bg-surface p-5 shadow-sm">
      <div className="h-5 w-2/3 rounded bg-surface-muted" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: lines }).map((_, idx) => (
          <div key={idx} className="h-3.5 w-full rounded bg-surface-muted" />
        ))}
      </div>
    </div>
  );
}
