import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductStatusBadge from './ProductStatusBadge';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Reusable supplier product card with image, status, quick stock update, and actions.
 */
function SupplierProductCard({
  product,
  isApprovedSupplier = false,
  onUpdateStock,
  onDelete,
  updatingStock = false,
}) {
  const [stockDraft, setStockDraft] = useState(
    String(product.stockQuantity ?? 0)
  );

  const handleStockSave = (e) => {
    e.preventDefault();
    if (onUpdateStock) {
      onUpdateStock(product._id, stockDraft);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-green-100 bg-white p-4 shadow-xs transition hover:border-green-200">
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-green-100 bg-green-50">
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

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/supplier/products/${product._id}`}
                className="truncate text-sm font-bold text-slate-900 hover:text-green-700"
              >
                {product.name}
              </Link>
              <ProductStatusBadge status={product.verificationStatus} />
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {product.brand} &bull; {product.subCategory}
            </p>
            <p className="mt-1 text-sm font-extrabold text-green-800">
              {formatPrice(product.price)}{' '}
              <span className="text-xs font-normal text-slate-500">
                / {product.packageSize} {product.unit}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Stock:{' '}
            <strong
              className={
                product.stockQuantity === 0
                  ? 'text-red-600'
                  : product.stockQuantity <= 10
                  ? 'text-amber-700'
                  : 'text-slate-800'
              }
            >
              {product.stockQuantity}
            </strong>
          </span>
          <span>Added {formatDate(product.createdAt)}</span>
        </div>

        {isApprovedSupplier && onUpdateStock && (
          <form onSubmit={handleStockSave} className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="1"
              aria-label={`Stock quantity for ${product.name}`}
              value={stockDraft}
              onChange={(e) => setStockDraft(e.target.value)}
              className="w-24 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={updatingStock}
              className="rounded-lg border border-green-700 px-2.5 py-1 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50 cursor-pointer"
            >
              {updatingStock ? 'Saving...' : 'Update Stock'}
            </button>
          </form>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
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
              onClick={() => onDelete && onDelete(product)}
              className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default SupplierProductCard;
