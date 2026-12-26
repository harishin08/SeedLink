import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SupplierLayout from '../components/SupplierLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import ProductStatusBadge from '../components/ProductStatusBadge';
import SupplierProductCard from '../components/SupplierProductCard';
import { useAuth } from '../context/AuthContext';
import {
  deleteSupplierProduct,
  getSupplierProducts,
  updateSupplierProductStock,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Supplier My Products page (/supplier/products) with search, filters, sorting,
 * quick stock update, card/table view, and CRUD actions.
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
    sort: 'newest',
    page: 1,
  });
  const [searchInput, setSearchInput] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [stockDrafts, setStockDrafts] = useState({});
  const [updatingStockId, setUpdatingStockId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSupplierProducts({ ...filters, limit: 10 });
      const list = res.products || [];
      setProducts(list);
      setStockDrafts(
        Object.fromEntries(
          list.map((p) => [p._id, String(p.stockQuantity ?? 0)])
        )
      );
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

  const handleUpdateStock = async (productId, rawValue) => {
    const qty = Number(rawValue);
    if (
      rawValue === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      qty < 0
    ) {
      setNotification({
        type: 'error',
        text: 'Stock quantity must be a whole number (0 or more).',
      });
      return;
    }

    setUpdatingStockId(productId);
    setNotification(null);
    try {
      const res = await updateSupplierProductStock(productId, qty);
      setNotification({ type: 'success', text: res.message });
      await loadProducts();
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setUpdatingStockId(null);
    }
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

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-green-800 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-green-800 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Cards
              </button>
            </div>

            {isApprovedSupplier && (
              <Link
                to="/supplier/products/add"
                className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
              >
                + Add New Product
              </Link>
            )}
          </div>
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {/* Search, Filters & Sort */}
        <section className="flex flex-col gap-3 rounded-2xl border border-green-100 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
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
              <option value="">All Categories</option>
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

            <select
              aria-label="Sort products"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value,
                  page: 1,
                }))
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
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
            {viewMode === 'cards' ? (
              <div className="grid gap-4 md:grid-cols-2">
                {products.map((product) => (
                  <SupplierProductCard
                    key={product._id}
                    product={product}
                    isApprovedSupplier={isApprovedSupplier}
                    updatingStock={updatingStockId === product._id}
                    onUpdateStock={handleUpdateStock}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-green-100 bg-white shadow-xs">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-green-50/70 text-xs font-bold uppercase tracking-wider text-slate-700">
                    <tr>
                      <th className="px-4 py-3.5">Product</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Price</th>
                      <th className="px-4 py-3.5">Stock</th>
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
                          {isApprovedSupplier ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                aria-label={`Stock for ${product.name}`}
                                value={stockDrafts[product._id] ?? '0'}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [product._id]: e.target.value,
                                  }))
                                }
                                className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-800 focus:border-green-600 focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={updatingStockId === product._id}
                                onClick={() =>
                                  handleUpdateStock(
                                    product._id,
                                    stockDrafts[product._id]
                                  )
                                }
                                className="rounded-lg border border-green-700 px-2 py-1 text-[11px] font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50 cursor-pointer"
                              >
                                {updatingStockId === product._id
                                  ? '...'
                                  : 'Save'}
                              </button>
                            </div>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {product.stockQuantity}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <ProductStatusBadge
                            status={product.verificationStatus}
                          />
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
            )}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              itemLabel="products"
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
