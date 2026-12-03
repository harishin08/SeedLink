import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';

/**
 * Protected Farmer Dashboard (/farmer/dashboard).
 */
function FarmerDashboardPage() {
  const { user } = useAuth();

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString()
    : 'N/A';

  return (
    <DashboardLayout roleLabel="Farmer Dashboard">
      <div className="space-y-6">
        {/* Welcome banner */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
            Verified Farmer Account
          </span>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Manage your agricultural profile and prepare for certified seed and
            fertilizer ordering in upcoming marketplace phases.
          </p>
        </section>

        {/* Profile & Account info */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">
              Farmer Profile Details
            </h2>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Full Name</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {user?.fullName}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-medium text-slate-500">Email Address</dt>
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
                <dt className="font-medium text-slate-500">Location</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {[user?.village, user?.district, user?.state]
                    .filter(Boolean)
                    .join(', ')}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="font-medium text-slate-500">Complete Address</dt>
                <dd className="mt-1 text-slate-800">{user?.address}</dd>
              </div>
            </dl>
          </section>

          <section className="space-y-6">
            <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-slate-900">
                Account Information
              </h2>
              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">Assigned Role</dt>
                  <dd className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-green-800">
                    {user?.role}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">Member Since</dt>
                  <dd className="font-semibold text-slate-900">{joinedDate}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">Session Security</dt>
                  <dd className="font-semibold text-green-700">
                    JWT HTTP-Only Cookie
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-dashed border-green-300 bg-green-50/70 p-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Upcoming Marketplace Module
              </span>
              <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                Browse Verified Seeds &amp; Fertilizers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Verified product catalog browsing, shopping cart, payment
                checkout, and live order tracking will be unlocked here in the
                next development phases.
              </p>
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default FarmerDashboardPage;
