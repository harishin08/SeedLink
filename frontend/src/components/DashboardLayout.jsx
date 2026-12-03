import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SeedLinkLogo from './SeedLinkLogo';
import { useAuth } from '../context/AuthContext';

/**
 * Shared dashboard layout header and container for Farmer, Supplier, and Admin roles.
 */
function DashboardLayout({ roleLabel, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    const loginPath =
      user?.role === 'admin'
        ? '/login/admin'
        : user?.role === 'supplier'
        ? '/login/supplier'
        : '/login/farmer';

    await logout();
    navigate(loginPath, { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-green-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link to="/" className="focus:outline-none">
              <SeedLinkLogo showTagline />
            </Link>
            <span className="hidden rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-green-800 sm:inline-flex">
              {roleLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-green-50 hover:text-green-700"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
            >
              {loggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

export default DashboardLayout;
