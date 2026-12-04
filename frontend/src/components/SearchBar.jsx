import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProductSuggestions } from '../services/api';
import { formatPrice } from '../utils/productHelpers';

/**
 * Backend-powered product search input with live suggestions dropdown and clear button.
 */
function SearchBar({
  initialValue = '',
  onSearch,
  placeholder = 'Search seeds, fertilizers, brands, manufacturers...',
  compact = false,
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const res = await getProductSuggestions(trimmed);
        setSuggestions(res.suggestions || []);
      } catch {
        setSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    const trimmed = query.trim();
    if (onSearch) {
      onSearch(trimmed);
    } else if (trimmed) {
      navigate(`/farmer/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/farmer/products');
    }
  };

  const handleClear = () => {
    setQuery('');
    setSuggestions([]);
    setShowDropdown(false);
    if (onSearch) {
      onSearch('');
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="flex items-center">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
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
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
          </span>

          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder={placeholder}
            aria-label="Search agricultural products"
            className={`w-full rounded-l-xl border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-100 ${
              compact ? 'py-2' : 'py-2.5'
            }`}
          />

          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>

        <button
          type="submit"
          className={`rounded-r-xl border border-l-0 border-green-700 bg-green-700 px-4 text-sm font-semibold text-white transition hover:bg-green-800 cursor-pointer ${
            compact ? 'py-2' : 'py-2.5'
          }`}
        >
          Search
        </button>
      </form>

      {/* Live backend search suggestions dropdown */}
      {showDropdown && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-green-100 bg-white shadow-lg">
          {loadingSuggestions ? (
            <p className="px-4 py-3 text-xs text-slate-500">
              Searching catalog...
            </p>
          ) : suggestions.length === 0 ? (
            <p className="px-4 py-3 text-xs text-slate-500">
              No quick matches for &ldquo;{query.trim()}&rdquo;. Press Search to
              run full catalog search.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {suggestions.map((item) => (
                <li key={item._id}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDropdown(false);
                      navigate(`/farmer/products/${item._id}`);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-green-50 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.brand} &bull; {item.subCategory}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-green-700">
                      {formatPrice(item.price)} / {item.packageSize} {item.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchBar;
