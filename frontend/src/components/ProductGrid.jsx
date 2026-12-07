import LoadingSpinner from './LoadingSpinner';
import ProductCard from './ProductCard';
import { FARMER_VISUALS } from '../utils/farmerVisuals';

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
      <div className="rounded-2xl border border-dashed border-green-200 bg-white p-8 text-center">
        <img
          src={FARMER_VISUALS.buyProducts.src}
          alt={FARMER_VISUALS.buyProducts.alt}
          className="mx-auto h-24 w-36 rounded-2xl border border-green-100 object-cover shadow-xs"
        />
        <h3 className="mt-4 text-base font-bold text-slate-900">{emptyTitle}</h3>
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
