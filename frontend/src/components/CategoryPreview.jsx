const PRODUCT_CATEGORIES = [
  {
    id: 'certified-crop-seeds',
    title: 'Certified Crop Seeds',
    badge: 'Lab Tested',
    description:
      'High-germination wheat, paddy, maize, and pulse seeds sourced from verified agricultural producers.',
    items: ['Paddy & Rice Varieties', 'High-Yield Wheat', 'Hybrid Maize & Pulses'],
  },
  {
    id: 'organic-bio-fertilizers',
    title: 'Organic & Bio-Fertilizers',
    badge: 'Eco-Friendly',
    description:
      'Natural compost, vermicompost, and microbial bio-fertilizers designed to enrich long-term soil fertility.',
    items: ['Vermicompost Blends', 'Nitrogen Fixers', 'Neem-Coated Organics'],
  },
  {
    id: 'soil-nutrients',
    title: 'NPK & Soil Micronutrients',
    badge: 'Balanced Nutrition',
    description:
      'Verified macro and micronutrient formulations that support healthy root development and crop resilience.',
    items: ['Balanced NPK Grades', 'Zinc & Boron Supplements', 'Water-Soluble Feeds'],
  },
  {
    id: 'vegetable-horticulture',
    title: 'Vegetable & Horticulture Seeds',
    badge: 'Seasonal Picks',
    description:
      'Disease-tolerant vegetable, fruit, and kitchen-garden seeds curated for diverse regional climates.',
    items: ['Tomato & Chilli Hybrids', 'Leafy Greens', 'Seasonal Gourds & Okra'],
  },
];

/**
 * Displays product category preview cards for upcoming marketplace catalog phases.
 */
function CategoryPreview() {
  return (
    <section id="categories" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
            Marketplace Preview
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Verified Product Categories
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Explore the core seed and fertilizer categories planned for SeedLink.
            Full catalog browsing, verification badges, and ordering will roll out
            in upcoming development phases.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCT_CATEGORIES.map((category) => (
            <article
              key={category.id}
              className="flex flex-col justify-between rounded-2xl border border-green-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-green-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700">
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 21V11m0 0c0-4 3.2-6.8 7-6.3 0 4-3 6.8-7 6.3Zm0 3c0-3.3-2.8-5.7-6-5.2 0 3.4 2.7 5.7 6 5.2Z"
                      />
                    </svg>
                  </div>

                  <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                    {category.badge}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {category.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {category.description}
                </p>

                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                  {category.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-xs font-medium text-slate-600"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-5 text-xs font-semibold text-green-700">
                Catalog Preview &bull; Upcoming Phase
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CategoryPreview;
