import { Link } from 'react-router-dom';
import {
  formatPrice,
  getEffectivePrice,
  getSupplierName,
  isProductVerified,
} from '../utils/productHelpers';

/**
 * Displays comparable agricultural products across suppliers with normalized unit pricing
 * and lowest-price highlighting.
 */
function PriceComparison({
  referenceProduct,
  comparisons = [],
  lowestPriceProductId = null,
}) {
  if (!comparisons.length) {
    return (
      <div className="rounded-2xl border border-dashed border-green-200 bg-white p-8 text-center">
        <h3 className="text-base font-bold text-slate-900">
          No Equivalent Products Found to Compare
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          Select a product from the catalog or choose another category group to
          compare prices across verified suppliers.
        </p>
        <Link
          to="/farmer/products"
          className="mt-4 inline-block rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {referenceProduct && (
        <div className="rounded-2xl border border-green-100 bg-green-50/70 p-4 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
            Comparing Equivalent Products For
          </p>
          <p className="mt-1 font-bold text-slate-900">
            {referenceProduct.name} ({referenceProduct.subCategory} &bull;{' '}
            {referenceProduct.packageSize} {referenceProduct.unit})
          </p>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-green-100 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-green-50/70 text-xs font-bold uppercase tracking-wider text-slate-700">
            <tr>
              <th className="px-4 py-3.5">Product &amp; Brand</th>
              <th className="px-4 py-3.5">Supplier</th>
              <th className="px-4 py-3.5">Package Size</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Price / Common Unit</th>
              <th className="px-4 py-3.5">Availability</th>
              <th className="px-4 py-3.5">Verification</th>
              <th className="px-4 py-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {comparisons.map((item) => {
              const isLowest =
                lowestPriceProductId &&
                item._id?.toString() === lowestPriceProductId;
              const verified = isProductVerified(item);
              const inStock = Number(item.stockQuantity) > 0;

              return (
                <tr
                  key={item._id}
                  className={isLowest ? 'bg-green-50/60' : 'hover:bg-slate-50/70'}
                >
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {item.name}
                      </span>
                      {isLowest && (
                        <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Lowest Comparable Price
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.brand} &bull; {item.subCategory}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 font-medium text-slate-800">
                    {getSupplierName(item.supplier)}
                  </td>

                  <td className="px-4 py-3.5 text-slate-700">
                    {item.packageSize} {item.unit}
                  </td>

                  <td className="px-4 py-3.5 font-bold text-slate-900">
                    {(() => {
                      const effectivePrice = getEffectivePrice(item);
                      const hasDiscount = effectivePrice < Number(item.price);
                      return (
                        <div className="flex flex-col">
                          <span>{formatPrice(effectivePrice)}</span>
                          {hasDiscount && (
                            <span className="text-xs font-medium text-slate-400 line-through">
                              {formatPrice(item.price)}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </td>

                  <td className="px-4 py-3.5 font-semibold text-green-800">
                    {item.comparableByUnit && item.pricePerCommonUnit !== null
                      ? `${formatPrice(item.pricePerCommonUnit)} / ${item.commonUnit}`
                      : 'Unit N/A'}
                  </td>

                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        inStock
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {inStock ? `In Stock (${item.stockQuantity})` : 'Out of Stock'}
                    </span>
                  </td>

                  <td className="px-4 py-3.5">
                    {verified ? (
                      <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                        Verified
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {item.verificationStatus || 'Pending'}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5">
                    <Link
                      to={`/farmer/products/${item._id}`}
                      className="text-xs font-semibold text-green-700 hover:underline"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PriceComparison;
