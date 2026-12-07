import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SupplierLayout from '../components/SupplierLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import ProductStatusBadge from '../components/ProductStatusBadge';
import { useAuth } from '../context/AuthContext';
import { getSupplierDashboard } from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const ACCOUNT_STATUS_BANNER = {
  pending: {
    classes: 'border-amber-200 bg-amber-50 text-amber-900',
    label: 'Pending Admin Approval',
    message:
      'Your supplier account is under administrator review. Adding or editing products is locked until approved.',
  },
  approved: {
    classes: 'border-green-200 bg-green-50 text-green-900',
    label: 'Approved Supplier',
    message:
      'Your supplier account is verified. Newly submitted products require administrator approval before appearing to farmers.',
  },
  rejected: {
    classes: 'border-red-200 bg-red-50 text-red-900',
    label: 'Application Rejected',
    message:
      'Your supplier verification request was not approved. Please review admin notes or contact SeedLink support.',
  },
};

const PRODUCT_STATUS_BADGE = {
  approved: 'bg-green-100 text-green-800',
  pending: 'bg-amber-100 text-amber-800',
  rejected: 'bg-red-100 text-red-800',
};

/**
 * Protected Supplier Dashboard (/supplier/dashboard).
 */
function SupplierDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getSupplierDashboard();
        if (active) setDashboard(res);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load supplier dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const details = user?.supplierDetails || {};
  const accountStatus =
    dashboard?.accountApprovalStatus || details.approvalStatus || 'pending';
  const statusInfo =
    ACCOUNT_STATUS_BANNER[accountStatus] || ACCOUNT_STATUS_BANNER.pending;
  const stats = dashboard?.stats || {};
  const recentProducts = dashboard?.recentProducts || [];
  const recentActivity = dashboard?.recentActivity || [];

  const statCards = [
    { label: 'Total Products', value: stats.totalProducts ?? 0, tone: 'text-slate-900' },
    { label: 'Approved Products', value: stats.approvedProducts ?? 0, tone: 'text-green-700' },
    { label: 'Pending Approval', value: stats.pendingProducts ?? 0, tone: 'text-amber-700' },
    { label: 'Rejected Products', value: stats.rejectedProducts ?? 0, tone: 'text-red-700' },
    { label: 'Total Stock', value: stats.totalStock ?? 0, tone: 'text-green-800' },
    { label: 'Out of Stock', value: stats.outOfStockProducts ?? 0, tone: 'text-red-700' },
  ];

  return (
    <SupplierLayout>
      <div className="space-y-6">
        {/* Welcome & Account Status */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Supplier Marketplace Management
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Welcome, {user?.fullName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Business:{' '}
                <strong className="text-slate-900">{details.businessName}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/supplier/profile"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Supplier Profile
              </Link>
              <Link
                to="/supplier/orders"
                className="rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-xs font-semibold text-green-800 hover:bg-green-100"
              >
                Manage Orders
              </Link>
              <Link
                to="/supplier/deliveries"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Deliveries
              </Link>
              <Link
                to="/supplier/products"
                className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
              >
                My Products
              </Link>
              {accountStatus === 'approved' && (
                <Link
                  to="/supplier/products/add"
                  className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
                >
                  + Add Product
                </Link>
              )}
            </div>
          </div>

          <div
            className={`mt-5 rounded-xl border px-4 py-3 text-sm ${statusInfo.classes}`}
          >
            <p className="font-semibold">
              Account Status: {statusInfo.label}
            </p>
            <p className="mt-0.5 text-xs">{statusInfo.message}</p>
            {details.approvalNotes && (
              <p className="mt-1 text-xs">Admin Notes: {details.approvalNotes}</p>
            )}
          </div>
        </section>

        {error && <Notification type="error" message={error} />}

        {loading ? (
          <div className="flex justify-center rounded-2xl border border-green-100 bg-white p-10">
            <LoadingSpinner label="Loading supplier inventory and product metrics..." />
          </div>
        ) : (
          <>
            {/* Real MongoDB Stats */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className={`mt-2 text-2xl font-extrabold ${card.tone}`}>
                    {card.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Recent Products & Inventory Overview */}
            <div className="grid gap-6 lg:grid-cols-12">
              <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Recent Products
                  </h2>
                  <Link
                    to="/supplier/products"
                    className="text-xs font-semibold text-green-700 hover:underline"
                  >
                    Manage All &rarr;
                  </Link>
                </div>

                {recentProducts.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                    No products submitted yet.
                    {accountStatus === 'approved' && (
                      <div className="mt-3">
                        <Link
                          to="/supplier/products/add"
                          className="inline-block rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
                        >
                          Add Your First Product
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                      <thead className="text-xs font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="py-2.5 pr-3">Product</th>
                          <th className="py-2.5 px-3">Price</th>
                          <th className="py-2.5 px-3">Stock</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 pl-3">Added</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {recentProducts.map((item) => (
                          <tr key={item._id}>
                            <td className="py-3 pr-3">
                              <Link
                                to={`/supplier/products/${item._id}`}
                                className="font-semibold text-slate-900 hover:text-green-700"
                              >
                                {item.name}
                              </Link>
                              <p className="text-xs text-slate-500">
                                {item.subCategory}
                              </p>
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-900">
                              {formatPrice(item.price)}
                            </td>
                            <td className="py-3 px-3 text-slate-700">
                              {item.stockQuantity}
                            </td>
                            <td className="py-3 px-3">
                              <ProductStatusBadge status={item.verificationStatus} />
                            </td>
                            <td className="py-3 pl-3 text-xs text-slate-500">
                              {formatDate(item.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Business Details & Inventory Summary */}
              <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs lg:col-span-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Business &amp; Inventory Overview
                </h2>
                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">GST Number</dt>
                    <dd className="font-semibold text-slate-900">
                      {details.gstNumber || 'Exempt / Not Set'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">Registration ID</dt>
                    <dd className="font-semibold text-slate-900">
                      {details.businessRegistrationDetails || 'N/A'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">Low Stock Items</dt>
                    <dd className="font-semibold text-amber-700">
                      {stats.lowStockProducts ?? 0}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-slate-500">Out of Stock Items</dt>
                    <dd className="font-semibold text-red-700">
                      {stats.outOfStockProducts ?? 0}
                    </dd>
                  </div>
                  <div className="py-2.5">
                    <dt className="text-slate-500">Location</dt>
                    <dd className="mt-1 font-medium text-slate-800">
                      {[user?.address, user?.district, user?.state]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            {/* Recent Product Activity */}
            <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">
                Recent Product Activity
              </h2>
              {recentActivity.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No recent submission or verification activity recorded yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100 text-sm">
                  {recentActivity.map((act, idx) => (
                    <li
                      key={`${act.productId}-${act.timestamp}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <Link
                          to={`/supplier/products/${act.productId}`}
                          className="font-semibold text-slate-900 hover:text-green-700"
                        >
                          {act.productName}
                        </Link>{' '}
                        <span className="text-xs font-semibold uppercase text-green-700">
                          [{act.action.replace(/_/g, ' ')}]
                        </span>{' '}
                        <span className="text-xs text-slate-600">
                          — {act.note}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatDate(act.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </SupplierLayout>
  );
}

export default SupplierDashboardPage;
