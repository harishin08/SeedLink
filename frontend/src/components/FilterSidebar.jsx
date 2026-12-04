import { CATEGORY_TAXONOMY } from '../utils/productHelpers';

/**
 * Product catalog filter panel supporting category, sub-category, brand,
 * price range, availability, verification status, and clear-all action.
 */
function FilterSidebar({
  filters,
  brands = [],
  lockedCategory = '',
  onFilterChange,
  onClearFilters,
}) {
  const activeCategory = lockedCategory || filters.category;
  const subCategories = activeCategory
    ? CATEGORY_TAXONOMY[activeCategory] || []
    : [...CATEGORY_TAXONOMY.Seeds, ...CATEGORY_TAXONOMY.Fertilizers];

  return (
    <aside
      aria-label="Product Filters"
      className="rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
          Filter Products
        </h2>
        <button
          type="button"
          onClick={onClearFilters}
          className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
        >
          Clear All
        </button>
      </div>

      <div className="mt-4 space-y-5 text-sm">
        {/* Top-level category (hidden/disabled if locked by /seeds or /fertilizers route) */}
        {!lockedCategory && (
          <div>
            <p className="font-semibold text-slate-700">Category</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {['', 'Seeds', 'Fertilizers'].map((cat) => (
                <button
                  key={cat || 'all'}
                  type="button"
                  onClick={() =>
                    onFilterChange({ category: cat, subCategory: '' })
                  }
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filters.category === cat
                      ? 'border-green-700 bg-green-700 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-green-50'
                  }`}
                >
                  {cat || 'All'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sub-category filter */}
        <div>
          <label
            htmlFor="filter-subcategory"
            className="block font-semibold text-slate-700"
          >
            Product Type
          </label>
          <select
            id="filter-subcategory"
            value={filters.subCategory}
            onChange={(e) => onFilterChange({ subCategory: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
          >
            <option value="">All Types</option>
            {subCategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        {/* Brand filter */}
        <div>
          <label
            htmlFor="filter-brand"
            className="block font-semibold text-slate-700"
          >
            Brand
          </label>
          <select
            id="filter-brand"
            value={filters.brand}
            onChange={(e) => onFilterChange({ brand: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
          >
            <option value="">All Brands</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>
        </div>

        {/* Price range */}
        <div>
          <p className="font-semibold text-slate-700">Price Range (₹)</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min ₹"
              aria-label="Minimum price"
              value={filters.minPrice}
              onChange={(e) => onFilterChange({ minPrice: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Max ₹"
              aria-label="Maximum price"
              value={filters.maxPrice}
              onChange={(e) => onFilterChange({ maxPrice: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Availability */}
        <div>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.inStock === 'true'}
              onChange={(e) =>
                onFilterChange({ inStock: e.target.checked ? 'true' : '' })
              }
              className="h-4 w-4 rounded border-slate-300 text-green-700 focus:ring-green-600"
            />
            <span className="font-medium text-slate-700">
              In Stock Available Only
            </span>
          </label>
        </div>

        {/* Verification Status */}
        <div>
          <label
            htmlFor="filter-verification"
            className="block font-semibold text-slate-700"
          >
            Verification Status
          </label>
          <select
            id="filter-verification"
            value={filters.verificationStatus}
            onChange={(e) =>
              onFilterChange({ verificationStatus: e.target.value })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
          >
            <option value="">All Approved Products</option>
            <option value="approved">Verified &amp; Approved Only</option>
          </select>
        </div>
      </div>
    </aside>
  );
}

export default FilterSidebar;
