import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SeedLinkLogo from './SeedLinkLogo';
import SupplierSidebar from './SupplierSidebar';

/**
 * Responsive shell layout for Supplier Dashboard, My Products, Add Product, Edit Product, and Product Details.
 */
function SupplierLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const approvalStatus = user?.supplierDetails?.approvalStatus || 'pending';
  const badgeClasses =
    approvalStatus === 'approved'
      ? 'bg-green-100 text-green-800 border-green-200'
      : approvalStatus === 'rejected'
      ? 'bg-red-100 text-red-800 border-red-200'
      : 'bg-amber-100 text-amber-800 border-amber-200';

  const handleLogout = async () => {
    await logout();
    navigate('/login/supplier', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-green-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open supplier navigation"
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-green-50 hover:text-green-700 lg:hidden cursor-pointer"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <Link to="/supplier/dashboard" className="focus:outline-none">
              <SeedLinkLogo showTagline />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden rounded-full border px-3 py-1 text-xs font-semibold capitalize sm:inline-flex ${badgeClasses}`}
            >
              Account: {approvalStatus}
            </span>

            {approvalStatus === 'approved' && (
              <Link
                to="/supplier/products/add"
                className="hidden rounded-lg border border-green-700 px-3.5 py-2 text-xs font-semibold text-green-700 hover:bg-green-50 sm:inline-flex"
              >
                + Add Product
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-green-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-green-800 sm:text-sm cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <SupplierSidebar
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default SupplierLayout;
