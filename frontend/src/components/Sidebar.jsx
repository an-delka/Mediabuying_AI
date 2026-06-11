const NAV = [
  { section: 'Головне' },
  { id: 'dashboard',       icon: '📊', label: 'Дашборд' },
  { id: 'campaigns',       icon: '📣', label: 'Кампанії' },
  { section: 'Аналітика ШІ' },
  { id: 'analytics',       icon: '📈', label: 'Метрики' },
  { id: 'predictions',     icon: '🎯', label: 'Прогнозування' },
  { id: 'fraud',           icon: '🛡️', label: 'Фрод-аналіз' },
  { id: 'recommendations', icon: '💡', label: 'Рекомендації' },
  { section: 'Дані' },
  { id: 'events',          icon: '📥', label: 'Рекламні події' },
]

export function Sidebar({ active, onNavigate }) {
  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        🤖 <span className="accent">MediaBuying</span> AI
        <small>Система штучного інтелекту</small>
      </div>

      {NAV.map((item, i) =>
        item.section ? (
          <div key={i} className="nav-section">{item.section}</div>
        ) : (
          <div
            key={item.id}
            className={`nav-item ${active === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </div>
        )
      )}
    </div>
  )
}
