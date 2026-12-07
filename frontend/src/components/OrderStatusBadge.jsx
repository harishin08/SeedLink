const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  accepted: 'bg-sky-100 text-sky-900 border-sky-300',
  processing: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  completed: 'bg-green-100 text-green-900 border-green-300',
  rejected: 'bg-red-100 text-red-900 border-red-300',
  cancelled: 'bg-slate-200 text-slate-800 border-slate-300',
};

const STATUS_LABELS = {
  pending: { en: 'Pending', te: 'వేచి ఉంది' },
  accepted: { en: 'Accepted', te: 'అంగీకరించబడింది' },
  processing: { en: 'Preparing', te: 'సిద్ధమవుతోంది' },
  completed: { en: 'Completed', te: 'పూర్తయింది' },
  rejected: { en: 'Rejected', te: 'తిరస్కరించబడింది' },
  cancelled: { en: 'Cancelled', te: 'రద్దు చేయబడింది' },
};

/**
 * Reusable status badge for orders with optional simple Telugu label for Farmers.
 */
function OrderStatusBadge({ status, bilingual = false }) {
  const normalized = (status || 'pending').toLowerCase();
  const classes = STATUS_STYLES[normalized] || STATUS_STYLES.pending;
  const entry = STATUS_LABELS[normalized] || {
    en: normalized,
    te: normalized,
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${classes}`}
    >
      {bilingual ? `${entry.te} • ${entry.en}` : entry.en}
    </span>
  );
}

export default OrderStatusBadge;
