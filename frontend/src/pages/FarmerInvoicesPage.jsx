import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { getInvoiceDownloadUrl, getInvoices } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Bilingual Farmer Invoices Page (/farmer/invoices) with printable preview and PDF download.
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
        <PageVoiceBanner
          speechId="invoices-guide"
          titleTe="మీ బిల్లులు మరియు రసీదులు ఎలా డౌన్‌లోడ్ చేయాలో వినండి"
          titleEn="Listen to Invoice & Bill Guide in Telugu"
          voiceText="ఇక్కడ మీ ప్రతి ఆర్డర్ బిల్లు ఉంటుంది. బిల్లు వివరాలు చూడటానికి వివరాలు బటన్ నొక్కండి. ఫోన్ లో సేవ్ చేసుకోవడానికి పిడిఎఫ్ డౌన్‌లోడ్ బటన్ నొక్కండి."
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.invoices.src}
              alt={FARMER_VISUALS.invoices.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                బిల్లులు &amp; రసీదులు • My Invoices
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                ప్రతి ఆర్డర్ యొక్క బిల్లును చూడండి మరియు PDF గా డౌన్‌లోడ్ చేయండి.
              </p>
            </div>
          </div>

          <Link
            to="/farmer/orders"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
          >
            <img
              src={FARMER_VISUALS.myOrders.src}
              alt={FARMER_VISUALS.myOrders.alt}
              className="h-5 w-7 rounded object-cover border border-white/60"
            />
            <span>నా ఆర్డర్లు • My Orders</span>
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
              placeholder="ఆర్డర్ నంబర్ తో వెతకండి • Search by order number..."
              className="min-h-[46px] min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-green-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-green-800 cursor-pointer"
            >
              వెతకండి • Search
            </button>
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="బిల్లులు లోడ్ అవుతున్నాయి... Loading invoices..." />
          </div>
        ) : invoices.length === 0 ? (
          <section className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <img
              src={FARMER_VISUALS.invoices.src}
              alt={FARMER_VISUALS.invoices.alt}
              className="mx-auto h-28 w-40 rounded-2xl border border-green-200 object-cover"
            />
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">
              బిల్లులు లేవు • No Invoices Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              మీరు ఆర్డర్ చేసినప్పుడు బిల్లులు ఆటోమేటిక్ గా తయారవుతాయి.
            </p>
          </section>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {invoices.map((inv) => (
                <article
                  key={inv._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold uppercase text-green-700">
                          {inv.invoiceNumber}
                        </p>
                        <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                          Order {inv.orderNumber}
                        </h2>
                      </div>
                      <PaymentStatusBadge status={inv.paymentStatus} bilingual />
                    </div>

                    <p className="mt-1.5 text-xs font-medium text-slate-600">
                      వ్యాపారి • Supplier:{' '}
                      <strong className="text-slate-900">
                        {inv.supplierDetails?.businessName ||
                          inv.supplierDetails?.fullName ||
                          'Verified Supplier'}
                      </strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      తేదీ • {formatDate(inv.invoiceDate)} &bull;{' '}
                      {inv.paymentMethod === 'razorpay'
                        ? 'ఆన్‌లైన్ • Razorpay'
                        : 'నగదు • Cash on Delivery'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <span className="text-xl font-extrabold text-green-900">
                      {formatPrice(inv.finalAmount)}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(inv)}
                        className="min-h-[42px] rounded-xl border-2 border-green-700 bg-white px-3.5 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50 cursor-pointer"
                      >
                        వివరాలు • View Details
                      </button>
                      <a
                        href={getInvoiceDownloadUrl(inv.order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center rounded-xl bg-green-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-green-800"
                      >
                        డౌన్‌లోడ్ • Download PDF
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
                <p className="text-xs font-extrabold uppercase text-green-700">
                  SeedLink బిల్లు • Invoice {previewInvoice.invoiceNumber}
                </p>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Order {previewInvoice.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="min-h-[38px] rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                మూసివేయండి • Close
              </button>
            </div>

            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="font-extrabold uppercase text-slate-500">
                  కొనుగోలుదారు • Billed To
                </p>
                <p className="mt-1 font-extrabold text-slate-900">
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
                <p className="font-extrabold uppercase text-slate-500">
                  వ్యాపారి • Sold By
                </p>
                <p className="mt-1 font-extrabold text-slate-900">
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
                <thead className="bg-green-50 font-extrabold text-green-900">
                  <tr>
                    <th className="px-3 py-2">సరుకు • Product</th>
                    <th className="px-3 py-2">సంఖ్య • Qty</th>
                    <th className="px-3 py-2">ధర • Price</th>
                    <th className="px-3 py-2 text-right">మొత్తం • Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(previewInvoice.items || []).map((it, idx) => (
                    <tr key={`${it.productName}-${idx}`}>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        {it.productName} ({it.packageSize} {it.unit})
                      </td>
                      <td className="px-3 py-2">{it.quantity}</td>
                      <td className="px-3 py-2">{formatPrice(it.unitPrice)}</td>
                      <td className="px-3 py-2 text-right font-extrabold">
                        {formatPrice(it.itemSubtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">ఉప మొత్తం • Subtotal</span>
                <span className="font-bold">
                  {formatPrice(previewInvoice.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">
                  డెలివరీ ఛార్జీలు • Delivery Charges
                </span>
                <span className="font-bold">
                  {formatPrice(previewInvoice.deliveryCharges)}
                </span>
              </div>
              <div className="flex justify-between pt-1 text-base font-extrabold text-green-900">
                <span>తుది మొత్తం • Final Amount</span>
                <span>{formatPrice(previewInvoice.finalAmount)}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <a
                href={getInvoiceDownloadUrl(previewInvoice.order)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
              >
                PDF డౌన్‌లోడ్ • Download PDF Invoice
              </a>
            </div>
          </div>
        </div>
      )}
    </FarmerLayout>
  );
}

export default FarmerInvoicesPage;
