import ProductStatusBadge from './ProductStatusBadge';
import { formatDate, formatPrice, getSupplierName } from '../utils/productHelpers';

/**
 * Reusable Admin moderation table for pending, approved, and rejected products.
 */
function ProductVerificationTable({
  products = [],
  onViewDetails,
  onOpenApprove,
  onOpenReject,
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-green-100 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-green-50/70 text-xs font-bold uppercase tracking-wider text-slate-700">
          <tr>
            <th className="px-4 py-3.5">Product</th>
            <th className="px-4 py-3.5">Supplier Business</th>
            <th className="px-4 py-3.5">Certification</th>
            <th className="px-4 py-3.5">Price &amp; Stock</th>
            <th className="px-4 py-3.5">Status</th>
            <th className="px-4 py-3.5">Submitted</th>
            <th className="px-4 py-3.5 text-right">Moderation</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((item) => {
            const certNum =
              item.approvalInfo?.certificationNumber ||
              item.certificationNumber ||
              '';
            const certBody =
              item.approvalInfo?.certificationBody ||
              item.certificationBody ||
              '';

            return (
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
                      <p className="font-bold text-slate-900">{item.name}</p>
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

                <td className="px-4 py-3.5 text-xs text-slate-600">
                  {certNum || certBody ? (
                    <div>
                      <p className="font-semibold text-slate-800">
                        {certNum || 'Not provided'}
                      </p>
                      <p className="text-slate-500">{certBody || '—'}</p>
                    </div>
                  ) : (
                    <span className="text-slate-400">None submitted</span>
                  )}
                </td>

                <td className="px-4 py-3.5">
                  <p className="font-bold text-slate-900">
                    {formatPrice(item.price)} / {item.packageSize} {item.unit}
                  </p>
                  <p className="text-xs text-slate-500">
                    Stock: {item.stockQuantity}
                  </p>
                </td>

                <td className="px-4 py-3.5">
                  <ProductStatusBadge status={item.verificationStatus} />
                </td>

                <td className="px-4 py-3.5 text-xs text-slate-500">
                  {formatDate(item.createdAt)}
                </td>

                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onViewDetails(item._id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      View
                    </button>
                    {item.verificationStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => onOpenApprove(item)}
                        className="rounded-lg bg-green-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {item.verificationStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => onOpenReject(item)}
                        className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default ProductVerificationTable;
