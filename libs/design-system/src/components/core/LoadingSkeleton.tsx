interface LoadingSkeletonProps {
  type?: 'card' | 'chart' | 'list' | 'text';
  count?: number;
  height?: string;
  label?: string;
}

export default function LoadingSkeleton({
  type = 'card',
  count = 1,
  height,
  label = 'Chargement en cours',
}: LoadingSkeletonProps) {
  const renderSkeleton = () => {
    switch (type) {
      case 'card':
        return (
          <div
            className="bg-[var(--ds-surface,#fff)] rounded-xl p-4 shadow-md animate-pulse motion-reduce:animate-none"
            style={{ height }}
          >
            <div className="h-6 bg-[var(--ds-border,#d1d5db)] rounded mb-3 w-3/4"></div>
            <div className="h-4 bg-[var(--ds-border,#d1d5db)] rounded mb-2"></div>
            <div className="h-4 bg-[var(--ds-border,#d1d5db)] rounded w-1/2"></div>
          </div>
        );

      case 'chart':
        return (
          <div
            className="bg-[var(--ds-surface,#fff)] rounded-xl p-4 shadow-md animate-pulse motion-reduce:animate-none"
            style={{ height: height || '300px' }}
          >
            <div className="h-6 bg-[var(--ds-border,#d1d5db)] rounded mb-4 w-1/3"></div>
            <div className="h-full bg-[var(--ds-border,#d1d5db)] rounded"></div>
          </div>
        );

      case 'list':
        return (
          <div className="flex items-center gap-3 p-3 bg-[var(--ds-surface,#fff)] rounded-lg shadow-sm animate-pulse motion-reduce:animate-none">
            <div className="w-12 h-12 bg-[var(--ds-border,#d1d5db)] rounded-full shrink-0"></div>
            <div className="flex-1">
              <div className="h-4 bg-[var(--ds-border,#d1d5db)] rounded mb-2"></div>
              <div className="h-3 bg-[var(--ds-border,#d1d5db)] rounded w-2/3"></div>
            </div>
          </div>
        );

      case 'text':
        return (
          <div className="space-y-2 animate-pulse motion-reduce:animate-none">
            <div className="h-4 bg-[var(--ds-border,#d1d5db)] rounded"></div>
            <div className="h-4 bg-[var(--ds-border,#d1d5db)] rounded"></div>
            <div className="h-4 bg-[var(--ds-border,#d1d5db)] rounded w-1/2"></div>
          </div>
        );

      default:
        return (
          <div
            className="bg-[var(--ds-border,#d1d5db)] rounded animate-pulse motion-reduce:animate-none"
            style={{ height }}
          ></div>
        );
    }
  };

  return (
    <output className="space-y-4" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index}>{renderSkeleton()}</div>
      ))}
    </output>
  );
}
