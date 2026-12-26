import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import SeedLinkLogo from './SeedLinkLogo';

const SIDEBAR_ITEMS = [
  {
    labelTe: 'ప్రధాన పేజీ',
    labelEn: 'Dashboard',
    to: '/farmer/dashboard',
    end: true,
    visual: FARMER_VISUALS.buyProducts,
  },
  {
    labelTe: 'సీడ్ లింక్ AI సహాయం',
    labelEn: 'SeedLink AI',
    to: '/farmer/ai',
    end: true,
    visual: FARMER_VISUALS.helpSupport,
  },
  {
    labelTe: 'సరుకులు కొనండి',
    labelEn: 'Buy Products',
    to: '/farmer/products',
    end: true,
    visual: FARMER_VISUALS.buyProducts,
  },
  {
    labelTe: 'విత్తనాలు కొనండి',
    labelEn: 'Buy Seeds',
    to: '/farmer/products/seeds',
    end: true,
    visual: FARMER_VISUALS.buySeeds,
  },
  {
    labelTe: 'ఎరువులు కొనండి',
    labelEn: 'Buy Fertilizers',
    to: '/farmer/products/fertilizers',
    end: true,
    visual: FARMER_VISUALS.buyFertilizers,
  },
  {
    labelTe: 'ధరలు పోల్చండి',
    labelEn: 'Compare Prices',
    to: '/farmer/compare',
    end: true,
    visual: FARMER_VISUALS.comparePrices,
  },
  {
    labelTe: 'నా సంచి',
    labelEn: 'My Cart',
    to: '/farmer/cart',
    end: true,
    visual: FARMER_VISUALS.myCart,
  },
  {
    labelTe: 'నా ఆర్డర్లు',
    labelEn: 'My Orders',
    to: '/farmer/orders',
    end: false,
    visual: FARMER_VISUALS.myOrders,
  },
  {
    labelTe: 'నా చెల్లింపులు',
    labelEn: 'Payment History',
    to: '/farmer/payments',
    end: true,
    visual: FARMER_VISUALS.payments,
  },
  {
    labelTe: 'డెలివరీ ట్రాకింగ్',
    labelEn: 'Delivery Tracking',
    to: '/farmer/deliveries',
    end: true,
    visual: FARMER_VISUALS.deliveryTracking,
  },
  {
    labelTe: 'బిల్లులు / రసీదులు',
    labelEn: 'Invoices (PDF)',
    to: '/farmer/invoices',
    end: true,
    visual: FARMER_VISUALS.invoices,
  },
  {
    labelTe: 'సరుకు అమ్మండి',
    labelEn: 'Sell Products',
    to: '/register/supplier',
    end: true,
    visual: FARMER_VISUALS.sellProducts,
  },
  {
    labelTe: 'సహాయం & మద్దతు',
    labelEn: 'Help & Support',
    to: '/farmer/help',
    end: true,
    visual: FARMER_VISUALS.helpSupport,
  },
  {
    labelTe: 'నా ప్రొఫైల్',
    labelEn: 'My Profile',
    to: '/farmer/profile',
    end: true,
    visual: FARMER_VISUALS.myProfile,
  },
];

/**
 * Large-tap photographic bilingual navigation sidebar for Farmers.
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
    <div className="flex h-full flex-col justify-between bg-white px-3.5 py-5">
      <div>
        <div className="mb-5 flex items-center justify-between px-2 lg:hidden">
          <SeedLinkLogo showTagline />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation sidebar"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            మూయండి • Close
          </button>
        </div>

        <p className="mb-2.5 px-3 text-xs font-extrabold uppercase tracking-wider text-green-800">
          రైతు మెనూ • Farmer Menu
        </p>

        <nav aria-label="Farmer Marketplace Navigation" className="space-y-1.5">
          {SIDEBAR_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-2.5 py-2 transition ${
                  isActive
                    ? 'bg-green-700 text-white shadow-xs'
                    : 'text-slate-800 hover:bg-green-50 hover:text-green-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <img
                    src={item.visual.src}
                    alt={item.visual.alt}
                    className={`h-10 w-14 shrink-0 rounded-lg object-cover ${
                      isActive ? 'ring-2 ring-white' : 'border border-green-200'
                    }`}
                  />
                  <span className="min-w-0 leading-tight">
                    <span className="block text-sm font-bold">
                      {item.labelTe}
                    </span>
                    <span
                      className={`block text-[11px] font-semibold ${
                        isActive ? 'text-green-100' : 'text-slate-500'
                      }`}
                    >
                      {item.labelEn}
                    </span>
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-4 border-t border-green-100 pt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[48px] w-full flex-col items-center justify-center rounded-xl border-2 border-red-200 bg-red-50 px-3 py-2 text-red-800 transition hover:bg-red-100 cursor-pointer"
        >
          <span className="text-sm font-extrabold">బయటకు వెళ్ళండి</span>
          <span className="text-[11px] font-semibold">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-72 shrink-0 border-r border-green-100 bg-white lg:block">
        <div className="sticky top-[73px] h-[calc(100vh-73px)] overflow-y-auto">
          {navContent}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-80 max-w-[88vw] overflow-y-auto border-r border-green-100 bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

export default FarmerSidebar;
