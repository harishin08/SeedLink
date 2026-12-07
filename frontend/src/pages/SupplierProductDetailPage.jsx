import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import SupplierLayout from '../components/SupplierLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import ProductStatusBadge from '../components/ProductStatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  getSupplierProductById,
  updateSupplierProductStock,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Supplier Product Details & Audit Trail page (/supplier/products/:id).
 */
function SupplierProductDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const isApproved = user?.supplierDetails?.approvalStatus === 'approved';
  const [product, setProduct] = useState(null);
  const [stockDraft, setStockDraft] = useState('');
  const [updatingStock, setUpdatingStock] = useState(false);
  const [stockNotice, setStockNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getSupplierProductById(id);
        if (active) {
          setProduct(res.product);
          setStockDraft(String(res.product?.stockQuantity ?? 0));
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load product.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const handleStockUpdate = async (e) => {
    e.preventDefault();
    const qty = Number(stockDraft);
    if (
      stockDraft === '' ||
      Number.isNaN(qty) ||
      !Number.isInteger(qty) ||
      qty < 0
    ) {
      setStockNotice({
        type: 'error',
        text: 'Stock quantity must be a whole number (0 or more).',
      });
      return;
    }

    setUpdatingStock(true);
    setStockNotice(null);
    try {
      const res = await updateSupplierProductStock(id, qty);
      setProduct(res.product);
      setStockDraft(String(res.product.stockQuantity));
      setStockNotice({ type: 'success', text: res.message });
    } catch (err) {
      setStockNotice({ type: 'error', text: err.message });
    } finally {
      setUpdatingStock(false);
    }
  };

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/supplier/products"
            className="text-sm font-semibold text-green-700 hover:underline"
          >
            &larr; Back to My Products
          </Link>
          {product && (
            <Link
              to={`/supplier/products/${product._id}/edit`}
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              Edit Product
            </Link>
          )}
        </div>

        {location.state?.notice && (
          <Notification type="success" message={location.state.notice} />
        )}
        {stockNotice && (
          <Notification
            type={stockNotice.type}
            message={stockNotice.text}
            onClose={() => setStockNotice(null)}
          />
        )}

        {loading ? (
          <div className="flex justify-center rounded-2xl border border-green-100 bg-white p-10">
            <LoadingSpinner label="Loading product details..." />
          </div>
        ) : error || !product ? (
          <Notification type="error" message={error || 'Product not found.'} />
        ) : (
          <>
            <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase text-green-700">
                    {product.category} &bull; {product.subCategory}
                  </span>
                  <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                    {product.name}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Brand: <strong>{product.brand}</strong> &bull; Manufacturer:{' '}
                    <strong>{product.manufacturer}</strong>
                  </p>
                </div>

                <ProductStatusBadge
                  status={product.verificationStatus}
                  prefix="Status"
                />
              </div>

              {product.approvalInfo?.remarks && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
                  <strong>Moderation Remarks:</strong>{' '}
                  {product.approvalInfo.remarks}
                </div>
              )}

              {product.images?.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {product.images.map((imgUrl) => (
                    <img
                      key={imgUrl}
                      src={imgUrl}
                      alt={product.name}
                      className="h-28 w-full rounded-xl border border-slate-200 object-cover"
                    />
                  ))}
                </div>
              )}

              <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-slate-500">Price</dt>
                  <dd className="font-bold text-slate-900">
                    {formatPrice(product.price)} / {product.packageSize}{' '}
                    {product.unit}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Discount Price</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.discountPrice !== null &&
                    product.discountPrice !== undefined
                      ? formatPrice(product.discountPrice)
                      : 'None'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Available Stock</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.stockQuantity}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Available Location</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.availableLocation || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Manufacturing Date</dt>
                  <dd className="font-semibold text-slate-900">
                    {formatDate(product.manufacturingDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Expiry Date</dt>
                  <dd className="font-semibold text-slate-900">
                    {formatDate(product.expiryDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Suitable Crops</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.suitableCrops?.length
                      ? product.suitableCrops.join(', ')
                      : 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Published to Farmers</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.isPublished ? 'Yes' : 'No'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    Certification Number
                  </dt>
                  <dd className="font-semibold text-slate-900">
                    {product.approvalInfo?.certificationNumber ||
                      product.certificationNumber ||
                      'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Certification Body</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.approvalInfo?.certificationBody ||
                      product.certificationBody ||
                      'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Comparable Group</dt>
                  <dd className="font-semibold text-slate-900">
                    {product.comparableGroup || 'Not set'}
                  </dd>
                </div>
              </dl>

              {isApproved && (
                <form
                  onSubmit={handleStockUpdate}
                  className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-green-100 bg-green-50/50 p-4"
                >
                  <label
                    htmlFor="detailStockInput"
                    className="text-xs font-bold uppercase tracking-wider text-slate-700"
                  >
                    Quick Stock Update:
                  </label>
                  <input
                    id="detailStockInput"
                    type="number"
                    min="0"
                    step="1"
                    value={stockDraft}
                    onChange={(e) => setStockDraft(e.target.value)}
                    className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-green-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={updatingStock}
                    className="rounded-xl bg-green-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                  >
                    {updatingStock ? 'Updating...' : 'Update Stock'}
                  </button>
                </form>
              )}

              <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Description</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {product.description}
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    Usage Instructions
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {product.usageInstructions || 'No usage instructions added.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Audit Trail */}
            {product.auditTrail?.length > 0 && (
              <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  Submission &amp; Review Audit Trail
                </h2>
                <ul className="mt-3 divide-y divide-slate-100 text-xs">
                  {product.auditTrail.map((entry, idx) => (
                    <li
                      key={`${entry.timestamp}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <span className="font-bold uppercase text-slate-800">
                          {entry.action.replace(/_/g, ' ')}
                        </span>{' '}
                        <span className="text-slate-600">— {entry.note}</span>
                      </div>
                      <span className="text-slate-500">
                        {formatDate(entry.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </SupplierLayout>
  );
}

export default SupplierProductDetailPage;
