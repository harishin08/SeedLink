import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import {
  approveAdminProduct,
  getAdminProductById,
  getAdminProducts,
  rejectAdminProduct,
} from '../services/api';
import { formatDate, formatPrice, getSupplierName } from '../utils/productHelpers';

const STATUS_BADGES = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

/**
 * Admin Product Approval & Moderation page (/admin/products).
 */
function AdminProductsPage() {
  const [statusTab, setStatusTab] = useState('pending');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // Moderation modals state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [approveTarget, setApproveTarget] = useState(null);
  const [certNumber, setCertNumber] = useState('');
  const [certBody, setCertBody] = useState('');
  const [approveRemarks, setApproveRemarks] = useState('');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminProducts({
        verificationStatus: statusTab === 'all' ? '' : statusTab,
        category: categoryFilter,
        q,
        page,
        limit: 12,
      });
      setCounts(
        res.counts || { total: 0, pending: 0, approved: 0, rejected: 0 }
      );
      setProducts(res.products || []);
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 }
      );
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [statusTab, categoryFilter, q, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleViewDetails = async (productId) => {
    setDetailLoading(true);
    setSelectedProduct(null);
    try {
      const res = await getAdminProductById(productId);
      setSelectedProduct(res.product);
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setActionLoading(true);
    setNotification(null);
    try {
      const res = await approveAdminProduct(approveTarget._id, {
        certificationNumber: certNumber.trim(),
        certificationBody: certBody.trim(),
        remarks: approveRemarks.trim(),
      });
      setNotification({ type: 'success', text: res.message });
      setApproveTarget(null);
      setCertNumber('');
      setCertBody('');
      setApproveRemarks('');
      await loadProducts();
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectRemarks.trim().length < 5) {
      setNotification({
        type: 'error',
        text: 'Please enter rejection remarks (at least 5 characters).',
      });
      return;
    }
    setActionLoading(true);
    setNotification(null);
    try {
      const res = await rejectAdminProduct(rejectTarget._id, {
        remarks: rejectRemarks.trim(),
      });
      setNotification({ type: 'success', text: res.message });
      setRejectTarget(null);
      setRejectRemarks('');
      await loadProducts();
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const tabs = [
    { key: 'pending', label: `Pending (${counts.pending})` },
    { key: 'approved', label: `Approved (${counts.approved})` },
    { key: 'rejected', label: `Rejected (${counts.rejected})` },
    { key: 'all', label: `All (${counts.total})` },
  ];

  return (
    <DashboardLayout roleLabel="Admin Product Moderation">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              Product Moderation Center
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900">
              Admin Product Approval
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review supplier submissions, verify product safety details, and
              approve or reject catalog visibility.
            </p>
          </div>

          <Link
            to="/admin/dashboard"
            className="rounded-xl border border-green-700 px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
          >
            &larr; Back to Admin Dashboard
          </Link>
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {/* Filter Tabs & Search */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusTab(tab.key);
                  setPage(1);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  statusTab === tab.key
                    ? 'bg-green-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-green-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setQ(searchInput.trim());
                setPage(1);
              }}
              className="flex flex-1 gap-2"
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by product name, brand, category, or manufacturer..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 cursor-pointer"
              >
                Search
              </button>
            </form>

            <select
              aria-label="Filter by product type"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Product Types</option>
              <option value="Seeds">Seeds</option>
              <option value="Fertilizers">Fertilizers</option>
            </select>
          </div>
        </section>

        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading moderation queue..." />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-green-200 bg-white p-10 text-center text-sm text-slate-600">
            No products found in this moderation view.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-green-100 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-green-50/70 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <tr>
                    <th className="px-4 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Supplier Business</th>
                    <th className="px-4 py-3.5">Price &amp; Stock</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-green-100 bg-green-50">
                            {item.images?.[0] ? (
                              <img
                                src={item.images[0]}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-green-700">
                                {item.category}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.brand} &bull; {item.subCategory}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-800">
                          {getSupplierName(item.supplier)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {[item.supplier?.district, item.supplier?.state]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">
                          {formatPrice(item.price)} / {item.packageSize}{' '}
                          {item.unit}
                        </p>
                        <p className="text-xs text-slate-500">
                          Stock: {item.stockQuantity}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            STATUS_BADGES[item.verificationStatus] ||
                            STATUS_BADGES.pending
                          }`}
                        >
                          {item.verificationStatus}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(item.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewDetails(item._id)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            View
                          </button>
                          {item.verificationStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => {
                                setApproveTarget(item);
                                setCertNumber(
                                  item.approvalInfo?.certificationNumber || ''
                                );
                                setCertBody(
                                  item.approvalInfo?.certificationBody || ''
                                );
                                setApproveRemarks('');
                              }}
                              className="rounded-lg bg-green-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {item.verificationStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(item);
                                setRejectRemarks('');
                              }}
                              className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </div>

      {/* Product Detail Inspection Modal */}
      {(detailLoading || selectedProduct) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-green-100 bg-white p-6 shadow-xl">
            {detailLoading ? (
              <div className="flex justify-center py-10">
                <LoadingSpinner label="Loading product review details..." />
              </div>
            ) : (
              selectedProduct && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-semibold uppercase text-green-700">
                        {selectedProduct.category} &bull;{' '}
                        {selectedProduct.subCategory}
                      </span>
                      <h3 className="mt-1 text-xl font-bold text-slate-900">
                        {selectedProduct.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Supplier: {getSupplierName(selectedProduct.supplier)} (
                        {selectedProduct.supplier?.email})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {selectedProduct.images?.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {selectedProduct.images.map((url) => (
                        <img
                          key={url}
                          src={url}
                          alt={selectedProduct.name}
                          className="h-24 w-full rounded-xl border object-cover"
                        />
                      ))}
                    </div>
                  )}

                  <p className="text-sm text-slate-700">
                    {selectedProduct.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
                    <div>
                      <strong>Brand:</strong> {selectedProduct.brand}
                    </div>
                    <div>
                      <strong>Manufacturer:</strong>{' '}
                      {selectedProduct.manufacturer}
                    </div>
                    <div>
                      <strong>Price:</strong>{' '}
                      {formatPrice(selectedProduct.price)} /{' '}
                      {selectedProduct.packageSize} {selectedProduct.unit}
                    </div>
                    <div>
                      <strong>Stock:</strong> {selectedProduct.stockQuantity}
                    </div>
                    <div>
                      <strong>Mfg Date:</strong>{' '}
                      {formatDate(selectedProduct.manufacturingDate)}
                    </div>
                    <div>
                      <strong>Expiry Date:</strong>{' '}
                      {formatDate(selectedProduct.expiryDate)}
                    </div>
                  </div>

                  {selectedProduct.approvalInfo?.remarks && (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <strong>Last Remarks:</strong>{' '}
                      {selectedProduct.approvalInfo.remarks}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Approve Product Modal */}
      {approveTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmApprove}
            className="w-full max-w-md space-y-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Approve Product
            </h3>
            <p className="text-xs text-slate-600">
              Approving <strong>{approveTarget.name}</strong> publishes it
              immediately to the farmer marketplace.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Certification Number (Optional)
              </label>
              <input
                type="text"
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value)}
                placeholder="e.g., SL-CERT-2026-01"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Certification Body (Optional)
              </label>
              <input
                type="text"
                value={certBody}
                onChange={(e) => setCertBody(e.target.value)}
                placeholder="e.g., SeedLink Verification Board"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Approval Remarks (Optional)
              </label>
              <textarea
                rows={2}
                value={approveRemarks}
                onChange={(e) => setApproveRemarks(e.target.value)}
                placeholder="Verification notes..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setApproveTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
              >
                {actionLoading ? 'Approving...' : 'Approve & Publish'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject Product Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md space-y-4 rounded-2xl border border-red-100 bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Reject Product</h3>
            <p className="text-xs text-slate-600">
              Provide clear remarks explaining why{' '}
              <strong>{rejectTarget.name}</strong> was rejected.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Rejection Remarks <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={rejectRemarks}
                onChange={(e) => setRejectRemarks(e.target.value)}
                placeholder="Missing batch details, invalid pricing, or unclear label image..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}

export default AdminProductsPage;
