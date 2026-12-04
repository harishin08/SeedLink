import LoadingSpinner from './LoadingSpinner';
import ProductCard from './ProductCard';

/**
 * Responsive product card grid with loading and empty-results handling.
 */
function ProductGrid({
  products = [],
  loading = false,
  emptyTitle = 'No products found',
  emptyMessage = 'No matching agricultural products are currently available.',
  onClearFilters = null,
  columnsClass = 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3',
}) {
  if (loading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white p-8">
        <LoadingSpinner label="Loading agricultural products..." />
      </div>
    );
  }

  if (!products.length) {
    return (
      <div className="rounded-2xl border border-dashed border-green-200 bg-white p-10 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-4a2 2 0 00-2 2v1a1 1 0 01-1 1h-2a1 1 0 01-1-1v-1a2 2 0 00-2-2H4"
            />
          </svg>
        </div>
        <h3 className="mt-3 text-base font-bold text-slate-900">{emptyTitle}</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          {emptyMessage}
        </p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
          >
            Clear Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`grid gap-5 ${columnsClass}`}>
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}

export default ProductGrid;
