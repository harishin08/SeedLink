import FarmerLayout from '../components/FarmerLayout';
import { useAuth } from '../context/AuthContext';

/**
 * Farmer Profile page (/farmer/profile) displaying authenticated farmer account details.
 */
function FarmerProfilePage() {
  const { user } = useAuth();
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN')
    : 'N/A';

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
            Farmer Profile
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
            {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verified SeedLink farmer account details stored in MongoDB.
          </p>
        </section>

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Personal &amp; Address Details
          </h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">Full Name</dt>
              <dd className="font-semibold text-slate-900">{user?.fullName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">Email Address</dt>
              <dd className="font-semibold text-slate-900">{user?.email}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">Mobile Number</dt>
              <dd className="font-semibold text-slate-900">
                {user?.mobileNumber || 'N/A'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">Role</dt>
              <dd className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-green-800">
                {user?.role}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">State</dt>
              <dd className="font-semibold text-slate-900">{user?.state}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">District</dt>
              <dd className="font-semibold text-slate-900">{user?.district}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">Village</dt>
              <dd className="font-semibold text-slate-900">{user?.village}</dd>
            </div>
            <div className="py-3">
              <dt className="font-medium text-slate-500">Complete Address</dt>
              <dd className="mt-1 font-medium text-slate-900">{user?.address}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt className="font-medium text-slate-500">Member Since</dt>
              <dd className="font-semibold text-slate-900">{joinedDate}</dd>
            </div>
          </dl>
        </section>
      </div>
    </FarmerLayout>
  );
}

export default FarmerProfilePage;
