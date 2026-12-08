import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import Notification from '../components/Notification';
import ProductGrid from '../components/ProductGrid';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getFeaturedProducts } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';

/**
 * Farmer-friendly Visual Dashboard (/farmer/dashboard) with large photographic
 * action cards, Telugu + English labels below each photograph, voice explanations,
 * and real catalog data.
 */
function FarmerDashboardPage() {
  const { user } = useAuth();
  const { itemCount } = useCart();

  const [featuredData, setFeaturedData] = useState({
    summary: { totalProducts: 0, inStockProducts: 0 },
    featuredSeeds: [],
    featuredFertilizers: [],
    recentProducts: [],
    verifiedProducts: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getFeaturedProducts();
        if (active) {
          setFeaturedData({
            summary: res.summary || { totalProducts: 0, inStockProducts: 0 },
            featuredSeeds: res.featuredSeeds || [],
            featuredFertilizers: res.featuredFertilizers || [],
            recentProducts: res.recentProducts || [],
            verifiedProducts: res.verifiedProducts || [],
          });
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load marketplace products.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const quickTiles = [
    {
      to: '/farmer/products/seeds',
      titleTe: 'విత్తనాలు కొనండి',
      titleEn: 'Buy Seeds',
      descTe: 'నాణ్యమైన విత్తనాలు ఎంచుకోండి',
      visual: FARMER_VISUALS.buySeeds,
    },
    {
      to: '/farmer/products/fertilizers',
      titleTe: 'ఎరువులు కొనండి',
      titleEn: 'Buy Fertilizers',
      descTe: 'వ్యవసాయ దుకాణం ఎరువుల బస్తాలు',
      visual: FARMER_VISUALS.buyFertilizers,
    },
    {
      to: '/farmer/products',
      titleTe: 'సరుకులు కొనండి',
      titleEn: 'Buy Products',
      descTe: 'రైతు మార్కెట్ సరుకులు చూడండి',
      visual: FARMER_VISUALS.buyProducts,
    },
    {
      to: '/register/supplier',
      titleTe: 'సరుకు అమ్మండి',
      titleEn: 'Sell Products',
      descTe: 'విత్తనాలు & ఎరువులు అమ్మండి',
      visual: FARMER_VISUALS.sellProducts,
    },
    {
      to: '/farmer/cart',
      titleTe: 'నా సంచి',
      titleEn: `My Cart (${itemCount})`,
      descTe: 'మీరు ఎంచుకున్న సరుకుల సంచి',
      visual: FARMER_VISUALS.myCart,
    },
    {
      to: '/farmer/orders',
      titleTe: 'నా ఆర్డర్లు',
      titleEn: 'My Orders',
      descTe: 'ఆర్డర్లు మరియు డెలివరీ స్థితి',
      visual: FARMER_VISUALS.myOrders,
    },
    {
      to: '/farmer/orders?tab=payments',
      titleTe: 'చెల్లింపులు',
      titleEn: 'Payments',
      descTe: 'ఆన్‌లైన్ & నగదు చెల్లింపులు',
      visual: FARMER_VISUALS.payments,
    },
    {
      to: '/farmer/deliveries',
      titleTe: 'డెలివరీ ట్రాకింగ్',
      titleEn: 'Delivery Tracking',
      descTe: 'మీ పొలానికి సరుకు డెలివరీ',
      visual: FARMER_VISUALS.deliveryTracking,
    },
    {
      to: '/farmer/compare',
      titleTe: 'ధరలు పోల్చండి',
      titleEn: 'Compare Prices',
      descTe: 'రెండు సరుకుల ధరలు పోల్చండి',
      visual: FARMER_VISUALS.comparePrices,
    },
    {
      to: '/farmer/help',
      titleTe: 'సహాయం & మద్దతు',
      titleEn: 'Help & Support',
      descTe: 'ఫోన్ ద్వారా సహాయం పొందండి',
      visual: FARMER_VISUALS.helpSupport,
    },
    {
      to: '/farmer/profile',
      titleTe: 'నా ప్రొఫైల్',
      titleEn: 'My Profile',
      descTe: 'మీ పేరు, గ్రామం మరియు ఫోన్',
      visual: FARMER_VISUALS.myProfile,
    },
    {
      to: '/farmer/invoices',
      titleTe: 'బిల్లులు / రసీదులు',
      titleEn: 'Invoices',
      descTe: 'కొనుగోలు బిల్లులు చూడండి',
      visual: FARMER_VISUALS.invoices,
    },
  ];

  return (
    <FarmerLayout>
      <div className="space-y-8">
        <PageVoiceBanner
          speechId="dashboard-welcome"
          titleTe={`నమస్కారం ${user?.fullName || 'రైతు గారు'}! సీడ్ లింక్ కు స్వాగతం`}
          titleEn="Welcome to SeedLink — Listen to Dashboard Guide in Telugu"
          voiceText={`నమస్కారం ${
            user?.fullName || 'రైతు గారు'
          }. ఈ పేజీలో మీరు నాణ్యమైన విత్తనాలు మరియు ఎరువులు కొనవచ్చు. మీ కొనుగోలు సంచి, ఆర్డర్లు, డెలివరీ వివరాలు, మరియు బిల్లులు పెద్ద బటన్ల ద్వారా సులభంగా చూడవచ్చు.`}
        />

        {/* Welcome & Live Inventory Counts */}
        <section className="rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-extrabold text-green-900">
                రైతు మార్కెట్ • Farmer Marketplace
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                స్వాగతం, {user?.fullName}
              </h1>
              <p className="mt-1.5 text-sm font-medium text-slate-700">
                కింద ఉన్న పెద్ద కార్డులపై నొక్కి విత్తనాలు, ఎరువులు, ఆర్డర్లు మరియు డెలివరీని చూడండి.
              </p>
              <p className="text-xs text-slate-500">
                Tap any card below to buy verified seeds &amp; fertilizers, check
                orders, or track delivery.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-green-200 bg-green-50 px-5 py-3.5 text-center">
                <p className="text-xs font-extrabold text-green-900">
                  అందుబాటులో ఉన్నవి
                </p>
                <p className="text-[11px] font-semibold text-green-700">
                  Total Products
                </p>
                <p className="mt-1 text-3xl font-extrabold text-green-900">
                  {featuredData.summary.totalProducts}
                </p>
              </div>
              <div className="rounded-2xl border border-green-200 bg-green-50 px-5 py-3.5 text-center">
                <p className="text-xs font-extrabold text-green-900">
                  సరుకు సిద్ధంగా ఉంది
                </p>
                <p className="text-[11px] font-semibold text-green-700">
                  In Stock Now
                </p>
                <p className="mt-1 text-3xl font-extrabold text-green-900">
                  {featuredData.summary.inStockProducts}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SeedLink AI Assistant Featured Card */}
        <section className="overflow-hidden rounded-2xl border-2 border-green-600 bg-gradient-to-r from-green-50 via-white to-emerald-50 p-5 shadow-xs sm:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <img
                src={FARMER_VISUALS.helpSupport.src}
                alt="SeedLink AI Farmer Assistant"
                className="h-20 w-24 shrink-0 rounded-2xl border-2 border-green-300 object-cover shadow-xs sm:h-24 sm:w-32"
              />
              <div>
                <span className="inline-flex rounded-full bg-green-700 px-3 py-0.5 text-[11px] font-extrabold text-white">
                  కొత్త సదుపాయం • SeedLink AI
                </span>
                <h2 className="mt-1.5 text-xl font-extrabold text-slate-900 sm:text-2xl">
                  సీడ్ లింక్ AI సహాయకుడిని అడగండి • Ask SeedLink AI
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-700">
                  విత్తనాలు, ఎరువులు, మీ బడ్జెట్, లేదా ఆర్డర్ ట్రాకింగ్ గురించి తెలుగులో మాట్లాడి లేదా టైప్ చేసి తెలుసుకోండి.
                </p>
                <p className="text-xs text-slate-500">
                  Supports Telugu, English &amp; Roman Telugu • Voice input &amp; spoken replies • Real SeedLink product &amp; order help
                </p>
              </div>
            </div>

            <Link
              to="/farmer/ai"
              className="inline-flex min-h-[52px] shrink-0 items-center justify-center rounded-xl bg-green-700 px-5 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-green-800"
            >
              AI సహాయకుడిని తెరవండి • Open SeedLink AI &rarr;
            </Link>
          </div>
        </section>

        {/* Large Visual Navigation Grid */}
        <section className="space-y-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              మీకు ఏమి కావాలి? • What would you like to do?
            </h2>
            <p className="text-xs font-medium text-slate-600">
              సులభంగా ఎంచుకోవడానికి పెద్ద బటన్లు • Tap a large card below
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {quickTiles.map((tile) => (
              <Link
                key={`${tile.to}-${tile.titleEn}`}
                to={tile.to}
                className="group flex flex-col overflow-hidden rounded-2xl border-2 border-green-100 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-green-600 hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={tile.visual.src}
                    alt={tile.visual.alt}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-center p-3.5 text-center">
                  <p className="text-base font-extrabold leading-snug text-slate-900">
                    {tile.titleTe}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-green-800">
                    {tile.titleEn}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-slate-600">
                    {tile.descTe}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {error && <Notification type="error" message={error} />}

        {/* Simplified Profile Card */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-4">
            <img
              src={FARMER_VISUALS.myProfile.src}
              alt={FARMER_VISUALS.myProfile.alt}
              className="h-14 w-14 shrink-0 rounded-2xl border-2 border-green-200 object-cover"
            />
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                నా వివరాలు • My Profile ({user?.fullName})
              </h2>
              <p className="text-xs font-medium text-slate-600">
                {[user?.village, user?.district, user?.state]
                  .filter(Boolean)
                  .join(', ') || 'Address saved'}{' '}
                &bull; {user?.mobileNumber || user?.email}
              </p>
            </div>
          </div>

          <Link
            to="/farmer/profile"
            className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-green-700 bg-white px-4 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50"
          >
            వివరాలు చూడండి • View Profile &rarr;
          </Link>
        </section>

        {/* Featured Seeds */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <img
                src={FARMER_VISUALS.buySeeds.src}
                alt={FARMER_VISUALS.buySeeds.alt}
                className="h-10 w-14 rounded-xl border border-green-200 object-cover"
              />
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  ప్రధాన విత్తనాలు • Featured Seeds
                </h2>
              </div>
            </div>
            <Link
              to="/farmer/products/seeds"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-green-200 bg-green-50 px-3.5 py-1.5 text-xs font-extrabold text-green-800 hover:bg-green-100"
            >
              అన్నీ చూడండి • View All Seeds &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.featuredSeeds}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="ప్రస్తుతం విత్తనాలు లేవు • No featured seeds yet"
            emptyMessage="వ్యాపారులు ఆమోదించిన విత్తనాలు ఇక్కడ కనిపిస్తాయి. Approved seed listings will appear here."
          />
        </section>

        {/* Featured Fertilizers */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <img
                src={FARMER_VISUALS.buyFertilizers.src}
                alt={FARMER_VISUALS.buyFertilizers.alt}
                className="h-10 w-14 rounded-xl border border-green-200 object-cover"
              />
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  ప్రధాన ఎరువులు • Featured Fertilizers
                </h2>
              </div>
            </div>
            <Link
              to="/farmer/products/fertilizers"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-green-200 bg-green-50 px-3.5 py-1.5 text-xs font-extrabold text-green-800 hover:bg-green-100"
            >
              అన్నీ చూడండి • View All Fertilizers &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.featuredFertilizers}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="ప్రస్తుతం ఎరువులు లేవు • No featured fertilizers yet"
            emptyMessage="వ్యాపారులు ఆమోదించిన ఎరువులు ఇక్కడ కనిపిస్తాయి. Approved fertilizer listings will appear here."
          />
        </section>

        {/* Verified Products */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-slate-900">
              ఆమోదించిన సరుకులు • Verified Products
            </h2>
            <Link
              to="/farmer/products?verificationStatus=approved"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-green-200 bg-green-50 px-3.5 py-1.5 text-xs font-extrabold text-green-800 hover:bg-green-100"
            >
              అన్నీ చూడండి • Browse Verified &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.verifiedProducts}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="ఆమోదించిన సరుకులు లేవు • No verified products"
            emptyMessage="Only products with an approved verification record appear here."
          />
        </section>

        {/* Recently Added Products */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-slate-900">
              కొత్తగా వచ్చిన సరుకులు • Recently Added
            </h2>
            <Link
              to="/farmer/products"
              className="inline-flex min-h-[40px] items-center rounded-xl border border-green-200 bg-green-50 px-3.5 py-1.5 text-xs font-extrabold text-green-800 hover:bg-green-100"
            >
              మొత్తం చూడండి • Browse All &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.recentProducts}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="సరుకులు లేవు • No recent products"
            emptyMessage="New verified products will appear here."
          />
        </section>
      </div>
    </FarmerLayout>
  );
}

export default FarmerDashboardPage;
