import { formatDate } from '../utils/productHelpers';

/**
 * Displays real product ratings, rating distribution, and customer reviews when present.
 * Never fabricates customer reviews when none exist in MongoDB.
 */
function RatingDisplay({ reviewSummary, reviews = [] }) {
  const averageRating = reviewSummary?.averageRating || 0;
  const totalReviews = reviewSummary?.totalReviews || 0;
  const distribution = reviewSummary?.distribution || {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  return (
    <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Farmer Ratings &amp; Reviews
          </h2>
          <p className="text-xs text-slate-500">
            Feedback from verified product buyers (review submission will open
            in an upcoming phase).
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-green-50 px-4 py-2">
          <span className="text-2xl font-extrabold text-green-800">
            {totalReviews > 0 ? averageRating.toFixed(1) : '—'}
          </span>
          <div className="text-xs">
            <p className="font-semibold text-green-900">
              {totalReviews > 0 ? 'Average Rating' : 'No Ratings Yet'}
            </p>
            <p className="text-slate-600">{totalReviews} total reviews</p>
          </div>
        </div>
      </div>

      {totalReviews === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
          No customer reviews have been recorded for this product yet.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Rating distribution bars */}
          <div className="space-y-2 lg:col-span-4">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distribution[star] || 0;
              const pct = totalReviews ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-8 font-semibold text-slate-700">
                    {star} ★
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-green-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-slate-500">{count}</span>
                </div>
              );
            })}
          </div>

          {/* Customer comments */}
          <div className="space-y-3 lg:col-span-8">
            {reviews.map((review) => (
              <article
                key={review._id || `${review.reviewerName}-${review.createdAt}`}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {review.reviewerName}
                  </p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-800">
                      {review.rating} / 5 ★
                    </span>
                    <span className="text-slate-500">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {review.comment}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default RatingDisplay;
