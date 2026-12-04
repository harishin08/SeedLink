import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import FilterSidebar from '../components/FilterSidebar';
import SortDropdown from '../components/SortDropdown';
import ProductGrid from '../components/ProductGrid';
import Pagination from '../components/Pagination';
import Notification from '../components/Notification';
import {
  getProductCategories,
  getProducts,
  searchProducts,
} from '../services/api';

/**
 * Agricultural Product Catalog page supporting /farmer/products,
 * /farmer/products/seeds, and /farmer/products/fertilizers.
 */
function FarmerProductsPage({ lockedCategory = '' }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    category: lockedCategory || searchParams.get('category') || '',
    subCategory: searchParams.get('subCategory') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock: searchParams.get('inStock') || '',
    verificationStatus: searchParams.get('verificationStatus') || '',
    q: searchParams.get('q') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
  });

  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const prevLockedCategoryRef = useRef(lockedCategory);

  // Reset category filter only when switching between /products, /products/seeds, /products/fertilizers
  useEffect(() => {
    if (prevLockedCategoryRef.current === lockedCategory) return;
    prevLockedCategoryRef.current = lockedCategory;
    setFilters((prev) => ({
      ...prev,
      category: lockedCategory || '',
      subCategory: '',
      page: 1,
    }));
  }, [lockedCategory]);

  // Sync URL query params cleanly when filters change
  useEffect(() => {
    const nextParams = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'category' && lockedCategory) return;
      if (v && !(k === 'page' && v === 1) && !(k === 'sort' && v === 'newest')) {
        nextParams.set(k, String(v));
      }
    });
    setSearchParams(nextParams, { replace: true });
  }, [filters, lockedCategory, setSearchParams]);

  // Load brands list from backend
  useEffect(() => {
    let active = true;
    getProductCategories()
      .then((res) => {
        if (active) setBrands(res.brands || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const requestParams = {
        ...filters,
        category: lockedCategory || filters.category,
        limit: 9,
      };
      const res = filters.q?.trim()
        ? await searchProducts(requestParams)
        : await getProducts(requestParams);

      setProducts(res.products || []);
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 9, totalPages: 1 }
      );
    } catch (err) {
      setError(err.message || 'Unable to load products.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [filters, lockedCategory]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));
  };

  const handleClearFilters = () => {
    setFilters({
      category: lockedCategory || '',
      subCategory: '',
      brand: '',
      minPrice: '',
      maxPrice: '',
      inStock: '',
      verificationStatus: '',
      q: '',
      sort: 'newest',
      page: 1,
    });
  };

  const pageTitle =
    lockedCategory === 'Seeds'
      ? 'Verified Seeds Catalog'
      : lockedCategory === 'Fertilizers'
      ? 'Verified Fertilizers Catalog'
      : 'Agricultural Product Catalog';

  return (
    <FarmerLayout
      searchQuery={filters.q}
      onSearch={(qVal) => handleFilterChange({ q: qVal })}
    >
      <div className="space-y-6">
        {/* Header & Controls */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {pageTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {filters.q
                ? `Showing backend search results for "${filters.q}" (${pagination.total} found)`
                : `Showing ${pagination.total} approved agricultural products`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="rounded-xl border border-green-200 bg-green-50 px-3.5 py-2 text-xs font-semibold text-green-800 lg:hidden cursor-pointer"
            >
              {mobileFiltersOpen ? 'Hide Filters' : 'Show Filters'}
            </button>
            <SortDropdown
              value={filters.sort}
              onChange={(sort) => handleFilterChange({ sort })}
            />
          </div>
        </section>

        {error && <Notification type="error" message={error} />}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Filters */}
          <div
            className={`lg:col-span-3 ${
              mobileFiltersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <FilterSidebar
              filters={filters}
              brands={brands}
              lockedCategory={lockedCategory}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
            />
          </div>

          {/* Product Grid & Pagination */}
          <div className="lg:col-span-9">
            <ProductGrid
              products={products}
              loading={loading}
              emptyTitle="No matching products found"
              emptyMessage={
                filters.q
                  ? `No products matched "${filters.q}". Try adjusting your search or clearing filters.`
                  : 'No published and approved products matched your current filter selection.'
              }
              onClearFilters={handleClearFilters}
            />

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={(nextPage) =>
                setFilters((prev) => ({ ...prev, page: nextPage }))
              }
            />
          </div>
        </div>
      </div>
    </FarmerLayout>
  );
}

export default FarmerProductsPage;
