import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import ProductGrid from '../components/ProductGrid';
import Notification from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import { getFeaturedProducts } from '../services/api';

/**
 * Farmer Dashboard (/farmer/dashboard) displaying personalized profile summary,
 * real catalog totals, featured seeds & fertilizers, recent additions, and verified items.
 */
function FarmerDashboardPage() {
  const { user } = useAuth();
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

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN')
    : 'N/A';

  return (
    <FarmerLayout>
      <div className="space-y-8">
        {/* Welcome & Quick Stats */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                Farmer Marketplace Dashboard
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Welcome back, {user?.fullName}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse verified agricultural seeds and fertilizers, compare
                prices across suppliers, and inspect batch certifications.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-green-100 bg-green-50/70 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase text-green-800">
                  Available Products
                </p>
                <p className="mt-1 text-2xl font-extrabold text-green-900">
                  {featuredData.summary.totalProducts}
                </p>
              </div>
              <div className="rounded-xl border border-green-100 bg-green-50/70 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase text-green-800">
                  In Stock Now
                </p>
                <p className="mt-1 text-2xl font-extrabold text-green-900">
                  {featuredData.summary.inStockProducts}
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:col-span-1">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Member Since
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {joinedDate}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-100 pt-5">
            <Link
              to="/farmer/products"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              Browse All Products
            </Link>
            <Link
              to="/farmer/products/seeds"
              className="rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-xs font-semibold text-green-800 hover:bg-green-100"
            >
              Explore Seeds
            </Link>
            <Link
              to="/farmer/products/fertilizers"
              className="rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-xs font-semibold text-green-800 hover:bg-green-100"
            >
              Explore Fertilizers
            </Link>
            <Link
              to="/farmer/compare"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Compare Prices
            </Link>
            <Link
              to="/farmer/cart"
              className="rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-xs font-semibold text-green-800 hover:bg-green-100"
            >
              Shopping Cart
            </Link>
            <Link
              to="/farmer/orders"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Orders
            </Link>
            <Link
              to="/farmer/deliveries"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Track Deliveries
            </Link>
            <Link
              to="/farmer/invoices"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Invoices
            </Link>
            <Link
              to="/farmer/profile"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Profile
            </Link>
          </div>
        </section>

        {error && <Notification type="error" message={error} />}

        {/* Farmer Profile & Account Summary */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Farmer Profile Summary
              </h2>
              <Link
                to="/farmer/profile"
                className="text-xs font-semibold text-green-700 hover:underline"
              >
                Full Profile &rarr;
              </Link>
            </div>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-semibold text-slate-900">{user?.fullName}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">{user?.email}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Location</dt>
                <dd className="font-semibold text-slate-900">
                  {[user?.village, user?.district, user?.state]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Account Information
            </h2>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Account Role</dt>
                <dd className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-green-800">
                  {user?.role}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Mobile Number</dt>
                <dd className="font-semibold text-slate-900">
                  {user?.mobileNumber || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Session Security</dt>
                <dd className="font-semibold text-green-700">
                  Verified JWT Session
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Featured Seeds */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Featured Seeds</h2>
            <Link
              to="/farmer/products/seeds"
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              View All Seeds &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.featuredSeeds}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="No featured seeds yet"
            emptyMessage="Approved seed listings added by verified suppliers will appear here automatically."
          />
        </section>

        {/* Featured Fertilizers */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Featured Fertilizers
            </h2>
            <Link
              to="/farmer/products/fertilizers"
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              View All Fertilizers &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.featuredFertilizers}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="No featured fertilizers yet"
            emptyMessage="Approved fertilizer listings added by verified suppliers will appear here automatically."
          />
        </section>

        {/* Verified Products */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Verified Products
            </h2>
            <Link
              to="/farmer/products?verificationStatus=approved"
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              Browse Verified &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.verifiedProducts}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="No verified products available"
            emptyMessage="Only products with an approved verification record appear in this section."
          />
        </section>

        {/* Recently Added Products */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Recently Added Products
            </h2>
            <Link
              to="/farmer/products?sort=newest"
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              View All &rarr;
            </Link>
          </div>
          <ProductGrid
            products={featuredData.recentProducts}
            loading={loading}
            columnsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            emptyTitle="No recent products yet"
            emptyMessage="Newly published and approved agricultural products will appear here."
          />
        </section>
      </div>
    </FarmerLayout>
  );
}

export default FarmerDashboardPage;
