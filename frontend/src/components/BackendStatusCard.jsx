/**
 * Displays live backend & API connectivity status returned from GET /api/health.
 */
function BackendStatusCard({ status, message, error, onRetry }) {
  const statusStyles = {
    checking: {
      badge: 'bg-amber-100 text-amber-800 border-amber-200',
      dot: 'bg-amber-500 animate-pulse',
      label: 'Checking Connection...',
    },
    connected: {
      badge: 'bg-green-100 text-green-800 border-green-200',
      dot: 'bg-green-600',
      label: 'Backend Connected',
    },
    error: {
      badge: 'bg-red-100 text-red-800 border-red-200',
      dot: 'bg-red-600',
      label: 'Backend Offline',
    },
  };

  const current = statusStyles[status] || statusStyles.checking;

  return (
    <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            System Health Check
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            API &amp; Database Connection Status
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${current.badge}`}
        >
          <span className={`h-2 w-2 rounded-full ${current.dot}`} />
          {current.label}
        </span>
      </div>

      <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 border border-slate-100">
        {status === 'checking' && (
          <p>Contacting <code className="font-mono text-green-700">GET /api/health</code>...</p>
        )}
        {status === 'connected' && (
          <div className="space-y-1">
            <p className="font-medium text-green-800">{message}</p>
            <p className="text-xs text-slate-500">
              Endpoint verified: <code className="font-mono">GET /api/health</code>
            </p>
          </div>
        )}
        {status === 'error' && (
          <div className="space-y-2">
            <p className="font-medium text-red-700">
              Unable to reach the SeedLink backend API.
            </p>
            {error && (
              <p className="text-xs text-slate-600">Details: {error}</p>
            )}
            <p className="text-xs text-slate-500">
              Ensure the Express server is running on port 5000 with a valid MongoDB Atlas connection.
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span>Phase 1 Foundation &bull; Express + MongoDB Atlas</span>
        <button
          type="button"
          onClick={onRetry}
          disabled={status === 'checking'}
          className="font-semibold text-green-700 hover:text-green-800 disabled:opacity-50 cursor-pointer"
        >
          Refresh Status
        </button>
      </div>
    </div>
  );
}

export default BackendStatusCard;
