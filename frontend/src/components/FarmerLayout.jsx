import { useState } from 'react';
import FarmerNavbar from './FarmerNavbar';
import FarmerSidebar from './FarmerSidebar';

/**
 * Shared Farmer Marketplace shell combining FarmerNavbar and FarmerSidebar.
 */
function FarmerLayout({ children, searchQuery = '', onSearch }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default FarmerLayout;
