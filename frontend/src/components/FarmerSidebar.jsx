import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SeedLinkLogo from './SeedLinkLogo';

const SIDEBAR_ITEMS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Dashboard', to: '/farmer/dashboard', end: true },
  { label: 'Browse Products', to: '/farmer/products', end: true },
  { label: 'Seeds', to: '/farmer/products/seeds', end: true },
  { label: 'Fertilizers', to: '/farmer/products/fertilizers', end: true },
  { label: 'Compare Products', to: '/farmer/compare', end: true },
  { label: 'Shopping Cart', to: '/farmer/cart', end: true },
  { label: 'My Orders', to: '/farmer/orders', end: false },
  { label: 'Delivery Tracking', to: '/farmer/deliveries', end: true },
  { label: 'Invoices', to: '/farmer/invoices', end: true },
  { label: 'My Profile', to: '/farmer/profile', end: true },
];

/**
 * Responsive navigation sidebar for the Farmer Marketplace.
 */
function FarmerSidebar({ mobileOpen, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (onClose) onClose();
    await logout();
    navigate('/login/farmer', { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <div className="mb-6 flex items-center justify-between px-2 lg:hidden">
          <SeedLinkLogo showTagline />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation sidebar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Farmer Marketplace
        </p>

        <nav aria-label="Farmer Marketplace Navigation" className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-green-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-green-50 hover:text-green-800'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-green-100 pt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 cursor-pointer"
        >
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-green-100 bg-white lg:block">
        <div className="sticky top-[69px] h-[calc(100vh-69px)] overflow-y-auto">
          {navContent}
        </div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-green-100 bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

export default FarmerSidebar;
