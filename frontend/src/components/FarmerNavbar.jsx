import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import SeedLinkLogo from './SeedLinkLogo';
import SearchBar from './SearchBar';

/**
 * Top navigation bar for Farmer Marketplace pages with search, cart badge, farmer info, and logout.
 */
function FarmerNavbar({ onOpenSidebar, searchQuery = '', onSearch }) {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login/farmer', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-green-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open farmer navigation"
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

          <Link to="/farmer/dashboard" className="focus:outline-none">
            <SeedLinkLogo showTagline />
          </Link>
        </div>

        <div className="hidden max-w-md flex-1 md:block">
          <SearchBar
            compact
            initialValue={searchQuery}
            onSearch={onSearch}
          />
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {user?.role === 'farmer' && (
            <>
              <Link
                to="/farmer/orders"
                className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-green-50 hover:text-green-800 md:inline-flex"
              >
                My Orders
              </Link>
              <Link
                to="/farmer/cart"
                aria-label={`Shopping cart with ${itemCount} items`}
                className="relative inline-flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 transition hover:bg-green-100"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-1.5 6h12.8M10 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z"
                  />
                </svg>
                <span className="hidden sm:inline">Cart</span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-green-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              </Link>
            </>
          )}

          <Link
            to="/farmer/profile"
            className="hidden items-center gap-2 rounded-xl border border-green-100 bg-green-50/70 px-3 py-1.5 text-xs font-semibold text-green-900 hover:bg-green-100 sm:inline-flex"
          >
            <span className="h-2 w-2 rounded-full bg-green-600" />
            {user?.fullName || 'Farmer'}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-green-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-green-800 sm:text-sm cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Mobile search bar */}
      <div className="border-t border-green-50 px-4 py-2.5 md:hidden">
        <SearchBar compact initialValue={searchQuery} onSearch={onSearch} />
      </div>
    </header>
  );
}

export default FarmerNavbar;
