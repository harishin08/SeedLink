import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE_MAP = {
  pending: {
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    label: 'Pending Admin Approval',
    message:
      'Your supplier application is under administrator review. You cannot add or list products until approved.',
  },
  approved: {
    classes: 'border-green-200 bg-green-50 text-green-800',
    label: 'Approved Supplier',
    message:
      'Your supplier account has been verified and approved by an administrator. Product management will be available in Phase 3.',
  },
  rejected: {
    classes: 'border-red-200 bg-red-50 text-red-800',
    label: 'Application Rejected',
    message:
      'Your supplier verification request was not approved. Please review admin notes or contact SeedLink support.',
  },
};

/**
 * Protected Supplier Dashboard (/supplier/dashboard).
 */
function SupplierDashboardPage() {
  const { user } = useAuth();
  const details = user?.supplierDetails || {};
  const approvalStatus = details.approvalStatus || 'pending';
  const statusInfo = STATUS_BADGE_MAP[approvalStatus] || STATUS_BADGE_MAP.pending;

  return (
    <DashboardLayout roleLabel="Supplier Dashboard">
      <div className="space-y-6">
        {/* Welcome & verification banner */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Supplier Account
              </span>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                Welcome, {user?.fullName}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Business: <strong className="text-slate-900">{details.businessName}</strong>
              </p>
            </div>

            <span
              className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-bold ${statusInfo.classes}`}
            >
              Status: {statusInfo.label}
            </span>
          </div>

          <div
            className={`mt-5 rounded-xl border px-4 py-3 text-sm ${statusInfo.classes}`}
          >
            <p className="font-medium">{statusInfo.message}</p>
            {details.approvalNotes && (
              <p className="mt-1 text-xs">Admin Notes: {details.approvalNotes}</p>
            )}
          </div>
        </section>

        {/* Business details & product management placeholder */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">
              Business &amp; Verification Details
            </h2>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Owner Name</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {user?.fullName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Business Name</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {details.businessName || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {user?.email}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Mobile Number</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {user?.mobileNumber || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">GST Number</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {details.gstNumber || 'Not Provided / Exempt'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Registration ID</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {details.businessRegistrationDetails || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Uploaded Document</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {details.licenseDocument?.originalName || 'No document attached'}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="font-medium text-slate-500">Business Address</dt>
                <dd className="mt-1 text-slate-800">
                  {[user?.address, user?.district, user?.state]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-dashed border-green-300 bg-green-50/70 p-6 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Product Management Placeholder
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                Seed &amp; Fertilizer Catalog Manager
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {approvalStatus === 'approved'
                  ? 'Your account is approved and ready. Product creation, batch verification, and inventory tools will appear here in Phase 3.'
                  : 'Product listing is currently locked. Once a SeedLink administrator approves your business license, you will be able to add verified seeds and fertilizers in Phase 3.'}
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-green-200 bg-white p-4 text-xs text-slate-600">
              <strong>Current Gate Status:</strong>{' '}
              <span className="uppercase font-semibold text-slate-900">
                {approvalStatus}
              </span>
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default SupplierDashboardPage;
