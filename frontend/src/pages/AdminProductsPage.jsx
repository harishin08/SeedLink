import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import ProductVerificationTable from '../components/ProductVerificationTable';
import ProductApprovalModal from '../components/ProductApprovalModal';
import ProductRejectionModal from '../components/ProductRejectionModal';
import ProductStatusBadge from '../components/ProductStatusBadge';
import {
  approveAdminProduct,
  getAdminProductById,
  getAdminProducts,
  rejectAdminProduct,
} from '../services/api';
import { formatDate, formatPrice, getSupplierName } from '../utils/productHelpers';

/**
 * Admin Product Verification & Moderation page (/admin/products and /admin/products/pending).
 */
function AdminProductsPage({ defaultStatusTab = 'pending' }) {
  const [statusTab, setStatusTab] = useState(defaultStatusTab);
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

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [approveTarget, setApproveTarget] = useState(null);
  const [certNumber, setCertNumber] = useState('');
  const [certBody, setCertBody] = useState('');
  const [approveRemarks, setApproveRemarks] = useState('');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    setStatusTab(defaultStatusTab);
    setPage(1);
  }, [defaultStatusTab]);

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

  const handleOpenApprove = (item) => {
    setApproveTarget(item);
    setCertNumber(
      item.approvalInfo?.certificationNumber || item.certificationNumber || ''
    );
    setCertBody(
      item.approvalInfo?.certificationBody || item.certificationBody || ''
    );
    setApproveRemarks('');
  };

  const handleOpenReject = (item) => {
    setRejectTarget(item);
    setRejectRemarks('');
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
              Admin Product Verification
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review supplier submissions, verify certification details, and
              approve or reject catalog visibility.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/products/pending"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              Pending Queue ({counts.pending})
            </Link>
            <Link
              to="/admin/dashboard"
              className="rounded-xl border border-green-700 px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              &larr; Back to Admin Dashboard
            </Link>
          </div>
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
            <ProductVerificationTable
              products={products}
              onViewDetails={handleViewDetails}
              onOpenApprove={handleOpenApprove}
              onOpenReject={handleOpenReject}
            />

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              itemLabel="products"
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
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold uppercase text-green-700">
                          {selectedProduct.category} &bull;{' '}
                          {selectedProduct.subCategory}
                        </span>
                        <ProductStatusBadge
                          status={selectedProduct.verificationStatus}
                        />
                      </div>
                      <h3 className="mt-1 text-xl font-bold text-slate-900">
                        {selectedProduct.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Supplier: {getSupplierName(selectedProduct.supplier)} (
                        {selectedProduct.supplier?.email})
                        {selectedProduct.supplier?.supplierDetails?.gstNumber
                          ? ` • GST: ${selectedProduct.supplier.supplierDetails.gstNumber}`
                          : ''}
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
                    <div>
                      <strong>Cert Number:</strong>{' '}
                      {selectedProduct.approvalInfo?.certificationNumber ||
                        selectedProduct.certificationNumber ||
                        'Not provided'}
                    </div>
                    <div>
                      <strong>Cert Body:</strong>{' '}
                      {selectedProduct.approvalInfo?.certificationBody ||
                        selectedProduct.certificationBody ||
                        'Not provided'}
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

      <ProductApprovalModal
        product={approveTarget}
        certNumber={certNumber}
        certBody={certBody}
        remarks={approveRemarks}
        loading={actionLoading}
        onCertNumberChange={setCertNumber}
        onCertBodyChange={setCertBody}
        onRemarksChange={setApproveRemarks}
        onConfirm={handleConfirmApprove}
        onCancel={() => setApproveTarget(null)}
      />

      <ProductRejectionModal
        product={rejectTarget}
        remarks={rejectRemarks}
        loading={actionLoading}
        onRemarksChange={setRejectRemarks}
        onConfirm={handleConfirmReject}
        onCancel={() => setRejectTarget(null)}
      />
    </DashboardLayout>
  );
}

export default AdminProductsPage;
