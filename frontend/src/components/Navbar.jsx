import { useState } from 'react';
import SeedLinkLogo from './SeedLinkLogo';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Categories', href: '#categories' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

/**
 * Responsive navigation bar with SeedLink branding, section links, and role entry triggers.
 */
function Navbar({ onRoleAction }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleRoleClick = (role) => {
    setMobileMenuOpen(false);
    onRoleAction(role);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-green-100 bg-white/95 backdrop-blur">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
        aria-label="Primary Navigation"
      >
        <a href="#home" className="focus:outline-none">
          <SeedLinkLogo showTagline />
        </a>

        {/* Desktop navigation links */}
        <ul className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-green-700"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop entry buttons */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={() => handleRoleClick('Farmer')}
            className="rounded-lg border border-green-700 px-4 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-50 cursor-pointer"
          >
            Farmer Portal
          </button>
          <button
            type="button"
            onClick={() => handleRoleClick('Supplier')}
            className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 cursor-pointer"
          >
            Supplier Portal
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-green-50 hover:text-green-700 md:hidden cursor-pointer"
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? (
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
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
          )}
        </button>
      </nav>

      {/* Mobile menu panel */}
      {mobileMenuOpen && (
        <div className="border-t border-green-100 bg-white px-4 pb-5 pt-3 md:hidden">
          <ul className="space-y-2">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-base font-medium text-slate-700 hover:bg-green-50 hover:text-green-700"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-green-100 pt-4">
            <button
              type="button"
              onClick={() => handleRoleClick('Farmer')}
              className="w-full rounded-lg border border-green-700 px-4 py-2.5 text-sm font-semibold text-green-700 hover:bg-green-50 cursor-pointer"
            >
              Farmer Portal
            </button>
            <button
              type="button"
              onClick={() => handleRoleClick('Supplier')}
              className="w-full rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Supplier Portal
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
