import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SupplierLayout from '../components/SupplierLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { deleteSupplierProduct, getSupplierProducts } from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const STATUS_STYLES = {
  approved: 'bg-green-100 text-green-800',
  pending: 'bg-amber-100 text-amber-800',
  rejected: 'bg-red-100 text-red-800',
};

/**
 * Supplier My Products page (/supplier/products) with search, filters, and CRUD actions.
 */
function SupplierProductsPage() {
  const { user } = useAuth();
  const isApprovedSupplier = user?.supplierDetails?.approvalStatus === 'approved';

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    verificationStatus: '',
    page: 1,
  });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSupplierProducts({ ...filters, limit: 10 });
      setProducts(res.products || []);
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 }
      );
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, q: searchInput.trim(), page: 1 }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setNotification(null);
    try {
      const res = await deleteSupplierProduct(deleteTarget._id);
      setNotification({ type: 'success', text: res.message });
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              My Products
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your submitted agricultural seeds and fertilizers ({pagination.total}{' '}
              total).
            </p>
          </div>

          {isApprovedSupplier && (
            <Link
              to="/supplier/products/add"
              className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
            >
              + Add New Product
            </Link>
          )}
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {/* Search & Filters */}
        <section className="flex flex-col gap-3 rounded-2xl border border-green-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search your products by name, brand, or category..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by product type"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  category: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Types</option>
              <option value="Seeds">Seeds</option>
              <option value="Fertilizers">Fertilizers</option>
            </select>

            <select
              aria-label="Filter by approval status"
              value={filters.verificationStatus}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  verificationStatus: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </section>

        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading your products..." />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-green-200 bg-white p-10 text-center">
            <h2 className="text-base font-bold text-slate-900">
              No products found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isApprovedSupplier
                ? 'Start by adding your first verified seed or fertilizer listing.'
                : 'Your account must be approved by an admin before adding products.'}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-green-100 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-green-50/70 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <tr>
                    <th className="px-4 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Quantity</th>
                    <th className="px-4 py-3.5">Approval Status</th>
                    <th className="px-4 py-3.5">Created</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-green-100 bg-green-50">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-green-700">
                                {product.category}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {product.brand} &bull; {product.packageSize}{' '}
                              {product.unit}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-slate-700">
                        {product.subCategory}
                      </td>

                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {formatPrice(product.price)}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`font-semibold ${
                            product.stockQuantity === 0
                              ? 'text-red-600'
                              : product.stockQuantity <= 10
                              ? 'text-amber-700'
                              : 'text-slate-800'
                          }`}
                        >
                          {product.stockQuantity}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            STATUS_STYLES[product.verificationStatus] ||
                            STATUS_STYLES.pending
                          }`}
                        >
                          {product.verificationStatus}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(product.createdAt)}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/supplier/products/${product._id}`}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View
                          </Link>
                          {isApprovedSupplier && (
                            <>
                              <Link
                                to={`/supplier/products/${product._id}/edit`}
                                className="rounded-lg border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800 hover:bg-green-100"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(product)}
                                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                              >
                                Delete
                              </button>
                            </>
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
              onPageChange={(nextPage) =>
                setFilters((prev) => ({ ...prev, page: nextPage }))
              }
            />
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? Deleted products cannot be recovered and will immediately be removed from the marketplace.`}
        confirmLabel="Yes, Delete Product"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SupplierLayout>
  );
}

export default SupplierProductsPage;
