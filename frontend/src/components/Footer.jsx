import { Link } from 'react-router-dom';
import SeedLinkLogo from './SeedLinkLogo';

/**
 * Footer component with SeedLink branding, portal links, and contact placeholders.
 */
function Footer() {
  return (
    <footer id="contact" className="bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Brand summary */}
          <div>
            <div className="inline-block rounded-xl bg-white px-3 py-2">
              <SeedLinkLogo />
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              SeedLink – Verified Seeds and Fertilizer Platform. Empowering
              sustainable agriculture through verified supply chains.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links &amp; Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#home" className="hover:text-green-400 transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#categories"
                  className="hover:text-green-400 transition-colors"
                >
                  Product Categories
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-green-400 transition-colors">
                  About SeedLink
                </a>
              </li>
              <li>
                <Link
                  to="/login/farmer"
                  className="hover:text-green-400 transition-colors"
                >
                  Farmer Portal
                </Link>
              </li>
              <li>
                <Link
                  to="/login/supplier"
                  className="hover:text-green-400 transition-colors"
                >
                  Supplier Portal
                </Link>
              </li>
              <li>
                <Link
                  to="/login/admin"
                  className="hover:text-green-400 transition-colors"
                >
                  Admin Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact information placeholders */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact Information
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>Email: contact@seedlink.example.com</li>
              <li>Phone: +91 00000 00000 (Placeholder)</li>
              <li>Address: Agri-Tech Innovation Center, Campus Road</li>
              <li>Support Hours: Mon – Sat, 9:00 AM – 6:00 PM</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} SeedLink Final-Year Project.
          </p>
          <p>Built with React, Tailwind CSS, Express.js &amp; MongoDB Atlas</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
