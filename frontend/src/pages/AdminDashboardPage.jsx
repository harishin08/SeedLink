import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { useAuth } from '../context/AuthContext';
import {
  getAdminDashboardStats,
  updateSupplierApprovalStatus,
} from '../services/api';

/**
 * Protected Admin Dashboard (/admin/dashboard) showing real MongoDB counts and supplier approval controls.
 */
function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [pendingSuppliers, setPendingSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [notification, setNotification] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminDashboardStats();
      setStats(data.stats);
      setPendingSuppliers(data.pendingSupplierAccounts || []);
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleApprovalDecision = async (supplierId, approvalStatus) => {
    setActionLoadingId(supplierId);
    setNotification(null);
    try {
      const res = await updateSupplierApprovalStatus(supplierId, {
        approvalStatus,
      });
      setNotification({ type: 'success', text: res.message });
      await loadDashboardData();
    } catch (err) {
      setNotification({ type: 'error', text: err.message });
    } finally {
      setActionLoadingId(null);
    }
  };

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers ?? 0 },
    { label: 'Total Farmers', value: stats?.totalFarmers ?? 0 },
    { label: 'Total Suppliers', value: stats?.totalSuppliers ?? 0 },
    { label: 'Pending Supplier Approvals', value: stats?.pendingSuppliers ?? 0 },
  ];

  return (
    <DashboardLayout roleLabel="Admin Dashboard">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              Administrator Control Center
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              Welcome, {user?.fullName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Live platform user counts from MongoDB Atlas and pending supplier
              verification requests.
            </p>
          </div>

          <Link
            to="/admin/products"
            className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800"
          >
            Moderate Products
          </Link>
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
            <LoadingSpinner label="Loading real-time platform statistics..." />
          </div>
        ) : (
          <>
            {/* Real MongoDB Stats Cards */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-green-700">
                    {card.value}
                  </p>
                </div>
              ))}
            </section>

            {/* Pending Supplier Approvals */}
            <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Pending Supplier Approvals
                  </h2>
                  <p className="text-xs text-slate-500">
                    Review newly registered suppliers before granting catalog
                    access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadDashboardData}
                  className="rounded-lg border border-green-700 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {pendingSuppliers.length === 0 ? (
                <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  No pending supplier applications right now.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {pendingSuppliers.map((supplier) => (
                    <div
                      key={supplier._id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1 text-sm">
                        <p className="font-bold text-slate-900">
                          {supplier.supplierDetails?.businessName} &bull;{' '}
                          <span className="font-medium text-slate-600">
                            {supplier.fullName}
                          </span>
                        </p>
                        <p className="text-xs text-slate-600">
                          {supplier.email} &bull; {supplier.mobileNumber} &bull;{' '}
                          {supplier.district}, {supplier.state}
                        </p>
                        <p className="text-xs text-slate-500">
                          Reg: {supplier.supplierDetails?.businessRegistrationDetails}
                          {supplier.supplierDetails?.gstNumber
                            ? ` • GST: ${supplier.supplierDetails.gstNumber}`
                            : ''}
                          {supplier.supplierDetails?.licenseDocument?.originalName
                            ? ` • Doc: ${supplier.supplierDetails.licenseDocument.originalName}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={actionLoadingId === supplier._id}
                          onClick={() =>
                            handleApprovalDecision(supplier._id, 'approved')
                          }
                          className="rounded-lg bg-green-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={actionLoadingId === supplier._id}
                          onClick={() =>
                            handleApprovalDecision(supplier._id, 'rejected')
                          }
                          className="rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* User Management Placeholder */}
            <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Upcoming Admin Module
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                Full User &amp; Product Verification Directory
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Full user management filtering, product batch verification, and
                platform order oversight will be added in upcoming development
                phases.
              </p>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

export default AdminDashboardPage;
