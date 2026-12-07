import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { getInvoiceDownloadUrl, getInvoices } from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Farmer Invoices Page (/farmer/invoices) with printable preview and PDF download.
 */
function FarmerInvoicesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewInvoice, setPreviewInvoice] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getInvoices({ q, page, limit: 15 });
      setInvoices(res.invoices || []);
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 }
      );
    } catch (err) {
      setError(err.message || 'Unable to load invoices.');
    } finally {
      setLoading(false);
    }
  }, [q, page]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Order Bills &amp; Receipts
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              My Invoices
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View or download PDF invoices for every supplier order.
            </p>
          </div>

          <Link
            to="/farmer/orders"
            className="rounded-xl bg-green-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
          >
            View My Orders
          </Link>
        </section>

        {error && <Notification type="error" message={error} />}

        <section className="rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQ(searchInput.trim());
              setPage(1);
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by order number or checkout ID..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Search
            </button>
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading invoices..." />
          </div>
        ) : invoices.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Invoices Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Invoices are generated automatically when you place an order.
            </p>
          </section>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {invoices.map((inv) => (
                <article
                  key={inv._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase text-green-700">
                          {inv.invoiceNumber}
                        </p>
                        <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                          Order {inv.orderNumber}
                        </h2>
                      </div>
                      <PaymentStatusBadge status={inv.paymentStatus} />
                    </div>

                    <p className="mt-1 text-xs text-slate-600">
                      Supplier:{' '}
                      <strong className="text-slate-900">
                        {inv.supplierDetails?.businessName ||
                          inv.supplierDetails?.fullName ||
                          'Verified Supplier'}
                      </strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      Date: {formatDate(inv.invoiceDate)} &bull; Method:{' '}
                      {inv.paymentMethod === 'razorpay'
                        ? 'Razorpay Online'
                        : 'Cash on Delivery'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <span className="text-xl font-extrabold text-green-800">
                      {formatPrice(inv.finalAmount)}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(inv)}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        View Details
                      </button>
                      <a
                        href={getInvoiceDownloadUrl(inv.order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl bg-green-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-800"
                      >
                        Download PDF
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* Invoice Preview Modal */}
      {previewInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-green-700">
                  SeedLink Invoice {previewInvoice.invoiceNumber}
                </p>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Order {previewInvoice.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="font-bold uppercase text-slate-500">Billed To</p>
                <p className="mt-1 font-bold text-slate-900">
                  {previewInvoice.farmerDetails?.fullName}
                </p>
                <p className="text-slate-600">
                  {previewInvoice.farmerDetails?.deliveryAddress?.addressLine},{' '}
                  {previewInvoice.farmerDetails?.deliveryAddress?.district},{' '}
                  {previewInvoice.farmerDetails?.deliveryAddress?.state} -{' '}
                  {previewInvoice.farmerDetails?.deliveryAddress?.pincode}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="font-bold uppercase text-slate-500">
                  Sold By (Supplier)
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  {previewInvoice.supplierDetails?.businessName}
                </p>
                <p className="text-slate-600">
                  {previewInvoice.supplierDetails?.district},{' '}
                  {previewInvoice.supplierDetails?.state}
                </p>
                {previewInvoice.supplierDetails?.gstNumber && (
                  <p className="text-slate-600">
                    GSTIN: {previewInvoice.supplierDetails.gstNumber}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-green-50 font-bold text-green-900">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Unit Price</th>
                    <th className="px-3 py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(previewInvoice.items || []).map((it, idx) => (
                    <tr key={`${it.productName}-${idx}`}>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {it.productName} ({it.packageSize} {it.unit})
                      </td>
                      <td className="px-3 py-2">{it.quantity}</td>
                      <td className="px-3 py-2">{formatPrice(it.unitPrice)}</td>
                      <td className="px-3 py-2 text-right font-bold">
                        {formatPrice(it.itemSubtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-semibold">
                  {formatPrice(previewInvoice.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Delivery Charges</span>
                <span className="font-semibold">
                  {formatPrice(previewInvoice.deliveryCharges)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-green-800 pt-1">
                <span>Final Amount</span>
                <span>{formatPrice(previewInvoice.finalAmount)}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <a
                href={getInvoiceDownloadUrl(previewInvoice.order)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
              >
                Download PDF Invoice
              </a>
            </div>
          </div>
        </div>
      )}
    </FarmerLayout>
  );
}

export default FarmerInvoicesPage;
