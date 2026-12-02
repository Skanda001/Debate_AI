/**
 * Minimal architectural skeleton placeholders while awaiting initial SSE metadata.
 */
function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-header">
        <div className="skeleton-icon shimmer" />
        <div className="skeleton-meta">
          <div
            className="skeleton-line shimmer"
            style={{ width: "55%", height: 12 }}
          />
          <div
            className="skeleton-line shimmer"
            style={{ width: "38%", height: 9, marginTop: 6 }}
          />
        </div>
      </div>
      <div className="skeleton-body">
        {[96, 82, 90, 68, 76, 52].map((w, i) => (
          <div
            key={i}
            className="skeleton-line shimmer"
            style={{ width: `${w}%`, height: 11, marginBottom: 11 }}
          />
        ))}
      </div>
      <div className="skeleton-footer">
        <div className="skeleton-chip shimmer" />
        <div className="skeleton-chip shimmer" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 2 }) {
  return (
    <section className="comparison-grid" data-count={Math.min(count, 4)}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </section>
  );
}

export default SkeletonCard;
