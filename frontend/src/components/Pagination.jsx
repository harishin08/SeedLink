/**
 * Accessible pagination bar for product catalog results.
 */
function Pagination({ page, totalPages, total, itemLabel = 'items', onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-100 bg-white px-4 py-3 shadow-xs">
      <p className="text-xs font-medium text-slate-600">
        Page <span className="font-bold text-slate-900">{page}</span> of{' '}
        <span className="font-bold text-slate-900">{totalPages}</span> ({total}{' '}
        {itemLabel})
      </p>

      <nav aria-label="Pagination" className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-green-50 disabled:opacity-45 cursor-pointer"
        >
          Previous
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              p === page
                ? 'bg-green-700 text-white'
                : 'border border-slate-200 text-slate-700 hover:bg-green-50'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-green-50 disabled:opacity-45 cursor-pointer"
        >
          Next
        </button>
      </nav>
    </div>
  );
}

export default Pagination;
