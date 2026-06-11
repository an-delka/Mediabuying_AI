export function StatCard({ label, value, sub, subClass = 'neutral' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className={`stat-sub ${subClass}`}>{sub}</div>}
    </div>
  )
}
