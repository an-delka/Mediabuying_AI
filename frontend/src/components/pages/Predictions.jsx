import { useEffect, useState } from 'react'
import { api } from '../../api'
import { CampaignSelect } from '../ui/CampaignSelect'
import { Spinner } from '../ui/Spinner'
import { RiskBadge } from '../ui/Badge'

function fmt(n, d = 2) { return Number(n || 0).toFixed(d) }
function fmtMoney(n) { return '$' + fmt(n) }

export function Predictions() {
  const [campaignId, setCampaignId] = useState('')
  const [data, setData]             = useState(null)
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    if (!campaignId) { setData(null); return }
    setLoading(true)
    api.getPredict(campaignId)
      .then((d) => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [campaignId])

  const pct   = data ? Math.round(data.probability * 100) : 0
  const color = data
    ? data.probability >= 0.6 ? '#48bb78' : data.probability >= 0.35 ? '#f6ad55' : '#fc8181'
    : '#718096'
  const alertClass = data
    ? data.probability >= 0.6 ? 'alert-success' : data.probability >= 0.35 ? 'alert-warning' : 'alert-danger'
    : ''

  return (
    <>
      <div className="page-header">
        <h1>Прогнозування конверсій</h1>
        <p>Логістична регресія: p = 1/(1+e<sup>−z</sup>), z = β₀ + β₁·CTR + β₂·CVR + β₃·CPC (FR-06)</p>
      </div>

      <CampaignSelect value={campaignId} onChange={setCampaignId} />

      {loading && <Spinner />}

      {data && !loading && (
        <div className="two-col">
          <div className="card">
            <div className="card-title">Результат прогнозу</div>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: 64, fontWeight: 800, color }}>{pct}%</div>
              <div style={{ fontSize: 14, color: '#718096', marginTop: 4 }}>Ймовірність конверсії</div>
              <div style={{ marginTop: 12 }}>
                <RiskBadge score={data.probability >= 0.6 ? 1 : data.probability >= 0.35 ? 0.5 : 0} />
                <span style={{ marginLeft: 8, fontSize: 13, color }}>
                  {data.conversion_label}
                </span>
              </div>
            </div>
            <div className="progress-bar" style={{ height: 10 }}>
              <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
            </div>
            <div className={`alert ${alertClass}`} style={{ marginTop: 16 }}>
              {data.probability >= 0.6
                ? '✅ Висока ймовірність — рекомендується збільшити ставку'
                : data.probability >= 0.35
                ? '⚠️ Середня ймовірність — підтримуйте поточний бюджет'
                : '❌ Низька ймовірність — розгляньте оптимізацію джерел трафіку'}
            </div>
          </div>

          <div className="card">
            <div className="card-title">Деталі моделі (Логістична регресія)</div>
            <div className="formula-block" style={{ marginBottom: 14 }}>
              Модель: <strong>{data.model}</strong><br />
              p = 1 / (1 + e<sup>−z</sup>)<br />
              z = β₀ + β₁·CTR + β₂·CVR_hist + β₃·CPC + β₄·Vol
            </div>
            <table>
              <thead>
                <tr><th>Ознака (feature)</th><th>Значення</th></tr>
              </thead>
              <tbody>
                <tr><td>CTR (x₁)</td><td>{fmt(data.features_used.ctr * 100, 2)}%</td></tr>
                <tr><td>CVR Historical (x₂)</td><td>{fmt(data.features_used.cvr_historical * 100, 2)}%</td></tr>
                <tr><td>Avg CPC (x₃)</td><td>{fmtMoney(data.features_used.avg_cpc)}</td></tr>
                <tr><td>Avg Impressions (x₄)</td><td>{Number(data.features_used.avg_impressions).toLocaleString()}</td></tr>
                <tr>
                  <td><strong>p (результат)</strong></td>
                  <td><strong style={{ color }}>{fmt(data.probability * 100, 1)}%</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
