import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import SearchBar from './SearchBar';
import SeedLinkLogo from './SeedLinkLogo';

/**
 * High-contrast, photographic bilingual top navigation bar for Farmers.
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
    <header className="sticky top-0 z-40 border-b-2 border-green-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open farmer navigation menu"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border-2 border-green-700 bg-green-50 px-1.5 py-1 text-[11px] font-extrabold text-green-950 hover:bg-green-100 sm:gap-1.5 sm:px-2 sm:text-xs lg:hidden cursor-pointer"
          >
            <img
              src={FARMER_VISUALS.buyProducts.src}
              alt={FARMER_VISUALS.buyProducts.alt}
              className="h-6 w-7 shrink-0 rounded-lg object-cover sm:h-7 sm:w-8"
            />
            <span className="leading-tight text-left whitespace-nowrap">
              మెనూ
              <span className="block text-[9px] font-semibold text-green-800">Menu</span>
            </span>
          </button>

          <Link to="/farmer/dashboard" className="shrink-0 focus:outline-none">
            <SeedLinkLogo showTagline compactOnMobile />
          </Link>
        </div>

        <div className="hidden min-w-0 max-w-md flex-1 lg:block">
          <SearchBar
            compact
            initialValue={searchQuery}
            onSearch={onSearch}
            placeholder="విత్తనాలు, ఎరువులు వెతకండి • Search seeds, fertilizers..."
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {user?.role === 'farmer' && (
            <>
              <Link
                to="/farmer/help"
                className="hidden min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-green-50 lg:inline-flex"
              >
                <img
                  src={FARMER_VISUALS.helpSupport.src}
                  alt={FARMER_VISUALS.helpSupport.alt}
                  className="h-7 w-10 rounded-lg object-cover"
                />
                <span className="leading-tight">
                  సహాయం
                  <span className="block text-[10px] font-semibold text-slate-500">
                    Help
                  </span>
                </span>
              </Link>

              <Link
                to="/farmer/orders"
                className="hidden min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-green-50 lg:inline-flex"
              >
                <img
                  src={FARMER_VISUALS.myOrders.src}
                  alt={FARMER_VISUALS.myOrders.alt}
                  className="h-7 w-10 rounded-lg object-cover"
                />
                <span className="leading-tight">
                  ఆర్డర్లు
                  <span className="block text-[10px] font-semibold text-slate-500">
                    Orders
                  </span>
                </span>
              </Link>

              <Link
                to="/farmer/cart"
                aria-label={`Shopping cart with ${itemCount} items`}
                className="relative inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border-2 border-green-700 bg-green-50 px-1.5 py-1 text-xs font-bold text-green-900 transition hover:bg-green-100 sm:min-h-[42px] sm:gap-2 sm:px-2.5 sm:py-1.5"
              >
                <img
                  src={FARMER_VISUALS.myCart.src}
                  alt={FARMER_VISUALS.myCart.alt}
                  className="h-6 w-7 shrink-0 rounded-lg object-cover sm:h-7 sm:w-10"
                />
                <span className="hidden leading-tight sm:block">
                  సంచి
                  <span className="block text-[10px] font-semibold text-green-800">
                    Cart
                  </span>
                </span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-green-700 px-1.5 py-0.5 text-[11px] font-extrabold text-white sm:min-w-6 sm:text-xs">
                  {itemCount}
                </span>
              </Link>
            </>
          )}

          <Link
            to="/farmer/profile"
            className="hidden min-h-[44px] items-center gap-2 rounded-xl border border-green-200 bg-green-50/70 px-2.5 py-1.5 text-xs font-bold text-green-950 hover:bg-green-100 lg:inline-flex"
          >
            <img
              src={FARMER_VISUALS.myProfile.src}
              alt={FARMER_VISUALS.myProfile.alt}
              className="h-7 w-7 rounded-full border border-green-300 object-cover"
            />
            <span className="max-w-[110px] truncate">
              {user?.fullName || 'Farmer'}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] shrink-0 rounded-xl bg-green-700 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-green-800 sm:min-h-[42px] sm:px-3.5 sm:py-2 sm:text-xs cursor-pointer"
          >
            <span className="block leading-tight">బయటకు</span>
            <span className="block text-[10px] font-medium text-green-100">
              Logout
            </span>
          </button>
        </div>
      </div>

      {/* Mobile & tablet search bar */}
      <div className="border-t border-green-50 px-4 py-2.5 lg:hidden">
        <SearchBar
          compact
          initialValue={searchQuery}
          onSearch={onSearch}
          placeholder="విత్తనాలు, ఎరువులు వెతకండి • Search..."
        />
      </div>
    </header>
  );
}

export default FarmerNavbar;
