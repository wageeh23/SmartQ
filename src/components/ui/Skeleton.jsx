export function Skeleton({ className = '', variant = 'rect' }) {
  const base = 'animate-pulse bg-gray-700/50 rounded';
  const variants = {
    rect: '',
    circle: '!rounded-full',
    text: 'h-4 rounded-md',
  };

  return <div className={`${base} ${variants[variant]} ${className}`} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-secondary-light rounded-2xl p-4 border border-secondary-light/50">
      <Skeleton className="w-full h-48 rounded-xl mb-4" />
      <Skeleton variant="text" className="w-3/4 mb-2" />
      <Skeleton variant="text" className="w-1/2 mb-3" />
      <div className="flex justify-between items-center">
        <Skeleton variant="text" className="w-1/3" />
        <Skeleton className="w-20 h-8 rounded-lg" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TableRowSkeleton({ cols = 5 }) {
  return (
    <tr>
      {Array.from({ length: cols }, (_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton variant="text" className="w-full" />
        </td>
      ))}
    </tr>
  );
}
