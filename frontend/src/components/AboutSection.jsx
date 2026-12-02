const PLATFORM_PILLARS = [
  {
    title: 'For Farmers',
    description:
      'Access authentic, germination-tested seeds and reliable fertilizers without the risk of counterfeit inputs.',
  },
  {
    title: 'For Verified Suppliers',
    description:
      'Showcase certified agricultural products directly to farmers with transparent verification and order workflows.',
  },
  {
    title: 'Admin Quality Oversight',
    description:
      'Dedicated verification workflow ensuring every seller and listed product meets agricultural safety standards.',
  },
];

/**
 * About SeedLink section outlining platform purpose and upcoming roadmap.
 */
function AboutSection() {
  return (
    <section
      id="about"
      className="border-y border-green-100 bg-green-50/50 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              About SeedLink
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Building Trust in Every Harvest
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Counterfeit and low-grade agricultural inputs directly impact crop
              yield and farmer livelihoods. SeedLink is being built as a modern
              digital bridge between farmers and verified seed and fertilizer
              suppliers.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              In <strong>Phase 1</strong>, the core MERN stack foundation,
              responsive user interface, MongoDB Atlas database integration, and
              API health monitoring are established for future feature modules.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
            {PLATFORM_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-green-100 text-green-700">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
