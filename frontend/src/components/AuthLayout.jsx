import { Link } from 'react-router-dom';
import SeedLinkLogo from './SeedLinkLogo';

/**
 * Shared layout wrapper for SeedLink authentication and password recovery pages.
 */
function AuthLayout({
  badge,
  title,
  subtitle,
  children,
  footerLinks = null,
  maxWidthClass = 'max-w-lg',
}) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-green-50/80 via-white to-green-50/40">
      <header className="border-b border-green-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <SeedLinkLogo showTagline />
          </Link>

          <Link
            to="/"
            className="text-sm font-semibold text-green-700 hover:text-green-800"
          >
            &larr; Back to Home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div
          className={`w-full ${maxWidthClass} rounded-2xl border border-green-100 bg-white p-6 shadow-sm sm:p-8`}
        >
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
              <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
              {badge}
            </span>
          )}

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {subtitle}
            </p>
          )}

          <div className="mt-6">{children}</div>

          {footerLinks && (
            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              {footerLinks}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
