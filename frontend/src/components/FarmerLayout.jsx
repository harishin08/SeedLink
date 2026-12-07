import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import FarmerNavbar from './FarmerNavbar';
import FarmerSidebar from './FarmerSidebar';

/**
 * Shared Farmer Marketplace shell combining FarmerNavbar, FarmerSidebar,
 * and a large-tap photographic mobile bottom navigation bar.
 */
function FarmerLayout({ children, searchQuery = '', onSearch }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { itemCount } = useCart();

  const mobileTabs = [
    { to: '/farmer/dashboard', labelTe: 'హోమ్', labelEn: 'Home', visual: FARMER_VISUALS.buySeeds },
    { to: '/farmer/products', labelTe: 'కొనండి', labelEn: 'Buy', visual: FARMER_VISUALS.buyProducts },
    {
      to: '/farmer/cart',
      labelTe: 'సంచి',
      labelEn: 'Cart',
      visual: FARMER_VISUALS.myCart,
      badge: itemCount,
    },
    { to: '/farmer/orders', labelTe: 'ఆర్డర్లు', labelEn: 'Orders', visual: FARMER_VISUALS.myOrders },
    { to: '/farmer/help', labelTe: 'సహాయం', labelEn: 'Help', visual: FARMER_VISUALS.helpSupport },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <FarmerNavbar
        onOpenSidebar={() => setMobileSidebarOpen(true)}
        searchQuery={searchQuery}
        onSearch={onSearch}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <FarmerSidebar
          mobileOpen={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
        />

        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom photographic quick-navigation bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t-2 border-green-200 bg-white/95 backdrop-blur lg:hidden"
      >
        {mobileTabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center py-1.5 text-center transition ${
                isActive
                  ? 'bg-green-50 text-green-800 font-extrabold ring-t-2 ring-green-700'
                  : 'text-slate-700 hover:bg-green-50/50'
              }`
            }
          >
            <div className="relative">
              <img
                src={tab.visual.src}
                alt={tab.visual.alt}
                className="h-7 w-10 rounded-lg border border-green-200 object-cover shadow-xs"
              />
              {tab.badge > 0 && (
                <span className="absolute -right-2 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-green-700 px-1 text-[10px] font-extrabold text-white">
                  {tab.badge}
                </span>
              )}
            </div>
            <span className="mt-0.5 text-[10px] font-bold leading-tight">
              {tab.labelTe}
            </span>
            <span className="text-[9px] font-semibold text-slate-500">
              {tab.labelEn}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default FarmerLayout;
