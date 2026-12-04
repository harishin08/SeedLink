const SORT_CHOICES = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

/**
 * Product sorting dropdown control.
 */
function SortDropdown({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="product-sort"
        className="text-xs font-semibold text-slate-600 whitespace-nowrap"
      >
        Sort by:
      </label>
      <select
        id="product-sort"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-green-600 focus:outline-none sm:text-sm"
      >
        {SORT_CHOICES.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default SortDropdown;
