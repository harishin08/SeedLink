const SORT_CHOICES = [
  { value: 'newest', label: 'కొత్తవి ముందు • Newest First' },
  { value: 'price_asc', label: 'తక్కువ ధర ముందు • Price: Low to High' },
  { value: 'price_desc', label: 'ఎక్కువ ధర ముందు • Price: High to Low' },
  { value: 'name_asc', label: 'పేరు ప్రకారం • Name: A to Z' },
];

/**
 * Product sorting dropdown control.
 */
function SortDropdown({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="product-sort"
        className="text-xs font-bold text-slate-700 whitespace-nowrap"
      >
        క్రమం • Sort:
      </label>
      <select
        id="product-sort"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-green-600 focus:outline-none sm:text-sm"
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
