import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import FilterSidebar from '../components/FilterSidebar';
import SortDropdown from '../components/SortDropdown';
import ProductGrid from '../components/ProductGrid';
import Pagination from '../components/Pagination';
import Notification from '../components/Notification';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import {
  getProductCategories,
  getProducts,
  searchProducts,
} from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';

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
      ? 'విత్తనాలు • Verified Seeds'
      : lockedCategory === 'Fertilizers'
      ? 'ఎరువులు • Verified Fertilizers'
      : 'సరుకులు కొనండి • Buy Products';

  const headerVisual =
    lockedCategory === 'Seeds'
      ? FARMER_VISUALS.buySeeds
      : lockedCategory === 'Fertilizers'
      ? FARMER_VISUALS.buyFertilizers
      : FARMER_VISUALS.buyProducts;

  return (
    <FarmerLayout
      searchQuery={filters.q}
      onSearch={(qVal) => handleFilterChange({ q: qVal })}
    >
      <div className="space-y-6">
        <PageVoiceBanner
          speechId={`products-guide-${lockedCategory || 'all'}`}
          titleTe="సరుకులు వెతికి కొనుగోలు చేయడం ఎలాగో వినండి"
          titleEn="Listen to Product Buying Guide in Telugu"
          voiceText="ఈ పేజీలో మీరు ఆమోదించిన విత్తనాలు మరియు ఎరువులను చూడవచ్చు. మీకు నచ్చిన సరుకు కింద ఉన్న సంచిలో వేయండి బటన్ నొక్కండి. లేదా వివరాలు బటన్ నొక్కి పూర్తి సమాచారం చూడండి."
        />

        {/* Quick Photographic Category Switcher Cards */}
        <div className="grid grid-cols-3 gap-3">
          <Link
            to="/farmer/products"
            className={`flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-center text-xs font-extrabold transition ${
              !lockedCategory
                ? 'border-green-700 bg-green-700 text-white shadow-xs'
                : 'border-green-100 bg-white text-slate-800 hover:bg-green-50'
            }`}
          >
            <img
              src={FARMER_VISUALS.buyProducts.src}
              alt={FARMER_VISUALS.buyProducts.alt}
              className="h-9 w-12 rounded-xl object-cover border border-white/50"
            />
            <span>అన్నీ • All</span>
          </Link>
          <Link
            to="/farmer/products/seeds"
            className={`flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-center text-xs font-extrabold transition ${
              lockedCategory === 'Seeds'
                ? 'border-green-700 bg-green-700 text-white shadow-xs'
                : 'border-green-100 bg-white text-slate-800 hover:bg-green-50'
            }`}
          >
            <img
              src={FARMER_VISUALS.buySeeds.src}
              alt={FARMER_VISUALS.buySeeds.alt}
              className="h-9 w-12 rounded-xl object-cover border border-white/50"
            />
            <span>విత్తనాలు • Seeds</span>
          </Link>
          <Link
            to="/farmer/products/fertilizers"
            className={`flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-center text-xs font-extrabold transition ${
              lockedCategory === 'Fertilizers'
                ? 'border-green-700 bg-green-700 text-white shadow-xs'
                : 'border-green-100 bg-white text-slate-800 hover:bg-green-50'
            }`}
          >
            <img
              src={FARMER_VISUALS.buyFertilizers.src}
              alt={FARMER_VISUALS.buyFertilizers.alt}
              className="h-9 w-12 rounded-xl object-cover border border-white/50"
            />
            <span>ఎరువులు • Fertilizers</span>
          </Link>
        </div>

        {/* Header & Controls */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={headerVisual.src}
              alt={headerVisual.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                {pageTitle}
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                {filters.q
                  ? `"${filters.q}" కోసం ${pagination.total} సరుకులు దొరికాయి • ${pagination.total} found`
                  : `${pagination.total} ఆమోదించిన సరుకులు • ${pagination.total} approved products`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="min-h-[44px] rounded-xl border-2 border-green-200 bg-green-50 px-4 py-2 text-xs font-extrabold text-green-900 lg:hidden cursor-pointer"
            >
              {mobileFiltersOpen
                ? 'ఫిల్టర్ దాచండి • Hide Filters'
                : 'ఫిల్టర్ చూడండి • Show Filters'}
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
              itemLabel="products"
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
