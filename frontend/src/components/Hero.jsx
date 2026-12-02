import BackendStatusCard from './BackendStatusCard';

/**
 * Landing page Hero section with SeedLink introduction, role entry UI buttons,
 * and live backend connectivity card.
 */
function Hero({ healthState, onRetryHealth, onRoleAction }) {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-b from-green-50/80 via-white to-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Value proposition & CTAs */}
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3.5 py-1 text-xs font-semibold text-green-800">
              <span className="h-2 w-2 rounded-full bg-green-600" />
              Phase 1 &bull; Verified Agricultural Marketplace Foundation
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              SeedLink – Verified Seeds and Fertilizer Platform
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Connecting farmers directly with verified suppliers of certified
              seeds, organic nutrients, and quality fertilizers—ensuring
              authentic agricultural inputs, transparent sourcing, and reliable
              delivery from farm supplier to field.
            </p>

            {/* UI-only Farmer & Supplier entry buttons */}
            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onRoleAction('Farmer')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 cursor-pointer"
              >
                Enter as Farmer
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => onRoleAction('Supplier')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-green-700 bg-white px-6 py-3.5 text-sm font-semibold text-green-700 transition hover:bg-green-50 cursor-pointer"
              >
                Join as Verified Supplier
              </button>
            </div>

            {/* Key trust highlights */}
            <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-green-100 pt-8 sm:grid-cols-3">
              <div>
                <dt className="text-sm font-bold text-slate-900">
                  Verified Sellers
                </dt>
                <dd className="mt-1 text-xs text-slate-600">
                  Admin-reviewed supplier credentials and product batches.
                </dd>
              </div>
              <div>
                <dt className="text-sm font-bold text-slate-900">
                  Certified Inputs
                </dt>
                <dd className="mt-1 text-xs text-slate-600">
                  Quality-tested seeds and balanced soil fertilizers.
                </dd>
              </div>
              <div>
                <dt className="text-sm font-bold text-slate-900">
                  End-to-End Tracking
                </dt>
                <dd className="mt-1 text-xs text-slate-600">
                  Transparent ordering and dispatch updates (upcoming phases).
                </dd>
              </div>
            </dl>
          </div>

          {/* Right column: Live backend connectivity status + visual summary card */}
          <div className="space-y-5 lg:col-span-5">
            <BackendStatusCard
              status={healthState.status}
              message={healthState.message}
              error={healthState.error}
              onRetry={onRetryHealth}
            />

            <div className="rounded-2xl border border-green-200 bg-green-700 p-6 text-white shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-green-100">
                Platform Architecture
              </p>
              <h3 className="mt-1.5 text-lg font-bold">
                MERN Stack Foundation Active
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-green-50">
                React + Vite + Tailwind CSS frontend integrated with a Node.js,
                Express.js, and MongoDB Atlas backend.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
