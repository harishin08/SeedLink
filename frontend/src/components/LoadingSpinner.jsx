/**
 * Accessible Tailwind CSS loading spinner for async requests and protected route checks.
 */
function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-[3px]',
    lg: 'h-10 w-10 border-4',
  };

  return (
    <div className="inline-flex items-center gap-2.5 text-sm font-medium text-green-800">
      <span
        className={`${sizeClasses[size] || sizeClasses.md} inline-block animate-spin rounded-full border-green-200 border-t-green-700`}
        role="status"
        aria-label={label}
      />
      {label && <span>{label}</span>}
    </div>
  );
}

export default LoadingSpinner;
