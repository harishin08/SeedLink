import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import PriceComparison from '../components/PriceComparison';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { compareProducts, getProducts } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { CATEGORY_TAXONOMY } from '../utils/productHelpers';

/**
 * Equivalent Product Price Comparison page (/farmer/compare).
 */
function FarmerComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const productIdParam = searchParams.get('productId') || '';
  const subCategoryParam = searchParams.get('subCategory') || '';

  const [catalogOptions, setCatalogOptions] = useState([]);
  const [comparisonData, setComparisonData] = useState({
    referenceProduct: null,
    comparisons: [],
    lowestPriceProductId: null,
    availableGroups: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load approved product list for quick comparison dropdown
  useEffect(() => {
    let active = true;
    getProducts({ limit: 50, sort: 'name_asc' })
      .then((res) => {
        if (active) setCatalogOptions(res.products || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadComparison = async () => {
      setLoading(true);
      setError('');
      try {
        const params = productIdParam
          ? { productId: productIdParam }
          : subCategoryParam
          ? { subCategory: subCategoryParam }
          : {};
        const res = await compareProducts(params);
        if (active) {
          setComparisonData({
            referenceProduct: res.referenceProduct || null,
            comparisons: res.comparisons || [],
            lowestPriceProductId: res.lowestPriceProductId || null,
            availableGroups: res.availableGroups || [],
          });
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to compare products.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadComparison();
    return () => {
      active = false;
    };
  }, [productIdParam, subCategoryParam]);

  const allSubCategories = [
    ...CATEGORY_TAXONOMY.Seeds,
    ...CATEGORY_TAXONOMY.Fertilizers,
  ];

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="compare-guide"
          titleTe="ధరలను పోల్చి తక్కువ ధరకు మంచి సరుకు ఎంచుకోండి"
          titleEn="Compare Prices Across Suppliers — Listen in Telugu"
          voiceText="ఈ పేజీలో మీరు ఒకే రకమైన విత్తనాలు లేదా ఎరువుల ధరలను వేర్వేరు వ్యాపారుల మధ్య పోల్చి తక్కువ ధర ఉన్న సరుకును ఎంచుకోవచ్చు."
        />

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.comparePrices.src}
              alt={FARMER_VISUALS.comparePrices.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                ధరలు పోల్చండి • Compare Product Prices
              </h1>
              <p className="mt-0.5 text-sm text-slate-600">
                వేర్వేరు వ్యాపారుల ధరలు మరియు ప్యాక్ పరిమాణం సులభంగా పోల్చండి.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="compare-product-select"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Select Reference Product
              </label>
              <select
                id="compare-product-select"
                value={productIdParam}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchParams(val ? { productId: val } : {});
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
              >
                <option value="">-- Choose a product to compare --</option>
                {catalogOptions.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name} ({item.brand} • {item.packageSize} {item.unit})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="compare-subcategory-select"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Or Compare by Sub-Category
              </label>
              <select
                id="compare-subcategory-select"
                value={subCategoryParam}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchParams(val ? { subCategory: val } : {});
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
              >
                <option value="">-- Choose sub-category --</option>
                {allSubCategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {error && <Notification type="error" message={error} />}

        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Calculating comparable supplier prices..." />
          </div>
        ) : !productIdParam && !subCategoryParam ? (
          <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Select a Product or Sub-Category to Compare
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose an item from the dropdown above or pick an available
              category group below to compare supplier prices per common unit.
            </p>
            {comparisonData.availableGroups.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {comparisonData.availableGroups.map((grp, idx) => (
                  <button
                    key={`${grp._id?.subCategory}-${grp._id?.comparableGroup}-${idx}`}
                    type="button"
                    onClick={() =>
                      setSearchParams({ subCategory: grp._id?.subCategory || '' })
                    }
                    className="rounded-xl border border-green-100 bg-green-50/50 p-4 text-left hover:border-green-300 hover:bg-green-50 cursor-pointer"
                  >
                    <p className="text-xs font-semibold uppercase text-green-700">
                      {grp._id?.category}
                    </p>
                    <p className="mt-1 font-bold text-slate-900">
                      {grp._id?.subCategory}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {grp.count} comparable listing{grp.count === 1 ? '' : 's'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <PriceComparison
            referenceProduct={comparisonData.referenceProduct}
            comparisons={comparisonData.comparisons}
            lowestPriceProductId={comparisonData.lowestPriceProductId}
          />
        )}
      </div>
    </FarmerLayout>
  );
}

export default FarmerComparePage;
