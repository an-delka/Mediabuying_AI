import { useEffect, useState } from 'react'
import { api } from '../../api'
import { StatCard } from '../ui/StatCard'
import { ActionBadge } from '../ui/Badge'
import { Spinner } from '../ui/Spinner'

function fmt(n, d = 2) { return Number(n).toFixed(d) }
function fmtMoney(n) { return '$' + fmt(n) }
function roiClass(roi) { return roi > 20 ? 'positive' : roi > 0 ? 'neutral' : 'negative' }

export function Dashboard({ onNavigate }) {
  const [campaigns, setCampaigns] = useState(null)
  const [recs, setRecs] = useState(null)

  useEffect(() => {
    api.getCampaigns().then((data) => {
      setCampaigns(data)
      const first = data.find((c) => c.status === 'ACTIVE')
      if (first) api.getRecommendations(first.campaign_id).then(setRecs).catch(() => setRecs([]))
      else setRecs([])
    })
  }, [])

  if (!campaigns) return <Spinner />

  const active = campaigns.filter((c) => c.status === 'ACTIVE').length
  const totalBudget = campaigns.reduce((s, c) => s + c.budget, 0)
  const totalSpent  = campaigns.reduce((s, c) => s + c.spent, 0)
  const totalConv   = campaigns.reduce((s, c) => s + c.conversions, 0)
  const avgRoi      = campaigns.length
    ? campaigns.reduce((s, c) => s + c.roi, 0) / campaigns.length
    : 0

  return (
    <>
      <div className="page-header">
        <h1>Дашборд</h1>
        <p>Зведена аналітика по всіх рекламних кампаніях</p>
      </div>

      <div className="stats-grid">
        <StatCard label="Активних кампаній"  value={active}          sub={`з ${campaigns.length} загальних`} />
        <StatCard label="Загальний бюджет"   value={fmtMoney(totalBudget)} sub={`витрачено ${fmtMoney(totalSpent)}`} />
        <StatCard label="Конверсії (всього)" value={totalConv}       sub="по всіх кампаніях" />
        <StatCard
          label="Середній ROI" value={`${fmt(avgRoi)}%`}
          sub={avgRoi > 0 ? '▲ прибутковість' : '▼ збитковість'}
          subClass={roiClass(avgRoi)}
        />
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-title">Кампанії — ROI</div>
          {campaigns.map((c) => {
            const pct = Math.min((c.spent / c.budget) * 100, 100)
            const color = c.roi > 0 ? '#48bb78' : '#fc8181'
            return (
              <div key={c.campaign_id} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13 }}>{c.name}</span>
                  <span className={roiClass(c.roi)} style={{ fontSize: 13, fontWeight: 700 }}>
                    ROI {fmt(c.roi)}%
                  </span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3, fontSize: 11, color: '#718096' }}>
                  <span>Витрачено {fmtMoney(c.spent)}</span>
                  <span>Бюджет {fmtMoney(c.budget)}</span>
                </div>
              </div>
            )
          })}
        </div>

        <div className="card">
          <div className="card-title">Останні рекомендації ШІ</div>
          {recs === null ? (
            <div className="loading-box"><div className="spinner" /></div>
          ) : recs.length === 0 ? (
            <p style={{ color: '#718096', fontSize: 13 }}>Немає рекомендацій</p>
          ) : (
            recs.slice(0, 4).map((r) => (
              <div key={r.source_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #1a2035' }}>
                <div>
                  <div style={{ fontSize: 13 }}>{r.source_name}</div>
                  <div style={{ fontSize: 11, color: '#718096' }}>{r.comment.substring(0, 60)}…</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <ActionBadge action={r.budget_action} />
                  <div style={{ fontSize: 11, color: '#718096', marginTop: 3 }}>Bid: ${fmt(r.recommended_bid)}</div>
                </div>
              </div>
            ))
          )}
          <button
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 12 }}
            onClick={() => onNavigate('recommendations')}
          >
            Всі рекомендації →
          </button>
        </div>
      </div>
    </>
  )
}
