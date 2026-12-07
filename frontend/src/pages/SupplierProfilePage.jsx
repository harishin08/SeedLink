import { useEffect, useState } from 'react';
import SupplierLayout from '../components/SupplierLayout';
import InputField from '../components/InputField';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import ProductStatusBadge from '../components/ProductStatusBadge';
import { useAuth } from '../context/AuthContext';
import { getSupplierProfile, updateSupplierProfile } from '../services/api';

/**
 * Supplier Profile page (/supplier/profile) displaying verified account info
 * and allowing updates to permitted profile fields.
 */
function SupplierProfilePage() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState(user);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    businessName: user?.supplierDetails?.businessName || '',
    mobileNumber: user?.mobileNumber || '',
    state: user?.state || '',
    district: user?.district || '',
    address: user?.address || '',
    gstNumber: user?.supplierDetails?.gstNumber || '',
    businessRegistrationDetails:
      user?.supplierDetails?.businessRegistrationDetails || '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await getSupplierProfile();
        if (active && res.user) {
          setProfile(res.user);
          setForm({
            fullName: res.user.fullName || '',
            businessName: res.user.supplierDetails?.businessName || '',
            mobileNumber: res.user.mobileNumber || '',
            state: res.user.state || '',
            district: res.user.district || '',
            address: res.user.address || '',
            gstNumber: res.user.supplierDetails?.gstNumber || '',
            businessRegistrationDetails:
              res.user.supplierDetails?.businessRegistrationDetails || '',
          });
        }
      } catch (err) {
        if (active) {
          setNotification({
            type: 'error',
            text: err.message || 'Unable to load supplier profile.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotification(null);
    try {
      const res = await updateSupplierProfile(form);
      if (res.user) {
        setProfile(res.user);
        setUser(res.user);
      }
      setNotification({ type: 'success', text: res.message });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const approvalStatus = profile?.supplierDetails?.approvalStatus || 'pending';

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
              Supplier Profile
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900">
              {profile?.supplierDetails?.businessName || profile?.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your supplier contact and business location details.
            </p>
          </div>
          <ProductStatusBadge status={approvalStatus} prefix="Verification" />
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {loading ? (
          <div className="flex justify-center rounded-2xl border border-green-100 bg-white p-10">
            <LoadingSpinner label="Loading supplier profile..." />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="text-lg font-bold text-slate-900">
                Account &amp; Verification Status
              </h2>
              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">Supplier Name</dt>
                  <dd className="font-semibold text-slate-900">
                    {profile?.fullName}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">Business Name</dt>
                  <dd className="font-semibold text-slate-900">
                    {profile?.supplierDetails?.businessName || 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">Email Address</dt>
                  <dd className="font-semibold text-slate-900">
                    {profile?.email}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">Mobile Number</dt>
                  <dd className="font-semibold text-slate-900">
                    {profile?.mobileNumber || 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">Location</dt>
                  <dd className="font-semibold text-slate-900">
                    {[profile?.district, profile?.state]
                      .filter(Boolean)
                      .join(', ') || 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-slate-500">Business Verification</dt>
                  <dd>
                    <ProductStatusBadge status={approvalStatus} />
                  </dd>
                </div>
                {profile?.supplierDetails?.approvalNotes && (
                  <div className="py-2.5">
                    <dt className="text-slate-500">Admin Verification Notes</dt>
                    <dd className="mt-1 text-xs font-medium text-slate-700">
                      {profile.supplierDetails.approvalNotes}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs lg:col-span-7">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Permitted Profile Details
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Email and business verification status are managed by SeedLink
                administrators and cannot be changed here.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <InputField
                    label="Supplier Full Name"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    required
                  />
                  <InputField
                    label="Business Name"
                    name="businessName"
                    value={form.businessName}
                    onChange={handleChange}
                    required
                  />
                  <InputField
                    label="Mobile Number"
                    name="mobileNumber"
                    value={form.mobileNumber}
                    onChange={handleChange}
                    required
                  />
                  <InputField
                    label="GST Number (Optional)"
                    name="gstNumber"
                    value={form.gstNumber}
                    onChange={handleChange}
                  />
                  <InputField
                    label="State"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    required
                  />
                  <InputField
                    label="District"
                    name="district"
                    value={form.district}
                    onChange={handleChange}
                    required
                  />
                </div>

                <InputField
                  label="Business Registration Details"
                  name="businessRegistrationDetails"
                  value={form.businessRegistrationDetails}
                  onChange={handleChange}
                />

                <InputField
                  label="Complete Business Address"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  multiline
                  rows={2}
                />

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Saving Changes...' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </SupplierLayout>
  );
}

export default SupplierProfilePage;
