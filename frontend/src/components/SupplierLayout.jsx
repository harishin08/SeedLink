import { useState } from 'react';
import SupplierNavbar from './SupplierNavbar';
import SupplierSidebar from './SupplierSidebar';

/**
 * Responsive shell layout for Supplier Dashboard, My Products, Add/Edit Product, Details, and Profile.
 */
function SupplierLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SupplierNavbar onOpenMobile={() => setMobileOpen(true)} />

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
