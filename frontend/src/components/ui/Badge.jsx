export function Badge({ value, type }) {
  const key = (type || value || '').toString().toLowerCase()
  return <span className={`badge badge-${key}`}>{value}</span>
}

export function StatusBadge({ status }) {
  return <Badge value={status} />
}

export function RiskBadge({ score }) {
  const level = score >= 0.7 ? 'HIGH' : score >= 0.3 ? 'MEDIUM' : 'LOW'
  return <Badge value={level} />
}

export function ActionBadge({ action }) {
  return <Badge value={action} />
}
