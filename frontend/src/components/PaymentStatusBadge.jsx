const PAYMENT_STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  processing: 'bg-sky-100 text-sky-900 border-sky-300',
  paid: 'bg-green-100 text-green-900 border-green-300',
  failed: 'bg-red-100 text-red-900 border-red-300',
  refunded: 'bg-purple-100 text-purple-900 border-purple-300',
  partially_refunded: 'bg-indigo-100 text-indigo-900 border-indigo-300',
};

const PAYMENT_STATUS_LABELS = {
  pending: { en: 'Pending', te: 'బాకీ ఉంది' },
  processing: { en: 'Processing', te: 'ప్రాసెస్ అవుతోంది' },
  paid: { en: 'Paid', te: 'చెల్లించబడింది' },
  failed: { en: 'Failed', te: 'విఫలమైంది' },
  refunded: { en: 'Refunded', te: 'వాపసు జరిగింది' },
  partially_refunded: { en: 'Partially Refunded', te: 'కొంత వాపసు' },
};

/**
 * High-contrast badge for payment statuses with optional Telugu labels.
 */
function PaymentStatusBadge({ status, bilingual = false }) {
  const key = (status || 'pending').toLowerCase();
  const classes = PAYMENT_STATUS_STYLES[key] || PAYMENT_STATUS_STYLES.pending;
  const entry = PAYMENT_STATUS_LABELS[key] || { en: key, te: key };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${classes}`}
    >
      {bilingual ? `${entry.te} • ${entry.en}` : entry.en}
    </span>
  );
}

export default PaymentStatusBadge;
