/**
 * SeedLink brand logo mark and wordmark component.
 */
function SeedLinkLogo({ showTagline = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-700 text-white shadow-sm ring-1 ring-green-800/10">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path d="M12 21V11" />
          <path d="M12 11c0-4.2 3.5-7 7.5-6.5C19.5 8.8 16.2 11.5 12 11Z" />
          <path d="M12 14c0-3.5-3-6-6.5-5.5C5.5 12 8.5 14.5 12 14Z" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="block text-xl font-bold tracking-tight text-slate-900">
          Seed<span className="text-green-700">Link</span>
        </span>
        {showTagline && (
          <span className="block text-[11px] font-medium text-green-700">
            Verified Agri-Inputs
          </span>
        )}
      </div>
    </div>
  );
}

export default SeedLinkLogo;
