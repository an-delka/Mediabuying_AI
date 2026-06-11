import { useEffect, useState } from 'react'
import { api } from '../../api'
import { CampaignSelect } from '../ui/CampaignSelect'
import { Spinner } from '../ui/Spinner'

function fmt(n, d = 2) { return Number(n || 0).toFixed(d) }
function fmtMoney(n) { return '$' + fmt(n) }
function roiClass(roi) { return roi > 20 ? 'positive' : roi > 0 ? 'neutral' : 'negative' }

function MetricItem({ name, value, sub, colorClass }) {
  return (
    <div className="metric-item">
      <div className="metric-name">{name}</div>
      <div className={`metric-val ${colorClass || ''}`}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#718096', marginTop: 3 }}>{sub}</div>}
    </div>
  )
}

export function Analytics({ preselect }) {
  const [campaignId, setCampaignId] = useState(preselect || '')
  const [metrics, setMetrics]       = useState(null)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)

  useEffect(() => { if (preselect) setCampaignId(String(preselect)) }, [preselect])

  useEffect(() => {
    if (!campaignId) { setMetrics(null); return }
    setLoading(true); setError(null)
    api.getMetrics(campaignId)
      .then((d) => { setMetrics(d); setLoading(false) })
      .catch((e) => { setError(e.message); setLoading(false) })
  }, [campaignId])

  return (
    <>
      <div className="page-header">
        <h1>Метрики ефективності</h1>
        <p>CTR, CVR, CPC, CPA, ROI — розрахунок за формулами розділу 2.2.3 (FR-05)</p>
      </div>

      <CampaignSelect value={campaignId} onChange={setCampaignId} />

      {loading && <Spinner />}
      {error   && <div className="alert alert-danger">⚠ {error}</div>}

      {metrics && !loading && (
        <>
          {metrics.error ? (
            <div className="alert alert-warning">⚠ {metrics.error}</div>
          ) : (
            <>
              <div className="metric-grid">
                <MetricItem name="CTR (Click-Through Rate)" value={`${fmt(metrics.ctr)}%`}
                  sub="Кліки / Покази × 100"
                  colorClass={metrics.ctr > 3 ? 'positive' : metrics.ctr > 1 ? 'neutral' : 'negative'} />
                <MetricItem name="CVR (Conversion Rate)" value={`${fmt(metrics.cvr)}%`}
                  sub="Конверсії / Кліки × 100"
                  colorClass={metrics.cvr > 2 ? 'positive' : metrics.cvr > 0.5 ? 'neutral' : 'negative'} />
                <MetricItem name="ROI" value={`${fmt(metrics.roi)}%`}
                  sub="(Дохід − Витрати) / Витрати × 100"
                  colorClass={roiClass(metrics.roi)} />
                <MetricItem name="CPC (Cost Per Click)" value={fmtMoney(metrics.cpc)}
                  sub="Витрати / Кліки" />
                <MetricItem name="CPA (Cost Per Action)" value={fmtMoney(metrics.cpa)}
                  sub="Витрати / Конверсії" />
                <MetricItem name="Прибутковість" value={fmtMoney(metrics.revenue - metrics.cost)}
                  sub="Дохід − Витрати"
                  colorClass={metrics.revenue > metrics.cost ? 'positive' : 'negative'} />
              </div>

              <div className="two-col">
                <div className="card">
                  <div className="card-title">Зведені дані</div>
                  <table>
                    <tbody>
                      {[
                        ['Покази', metrics.impressions.toLocaleString()],
                        ['Кліки', metrics.clicks.toLocaleString()],
                        ['Конверсії', metrics.conversions],
                        ['Витрати', fmtMoney(metrics.cost)],
                        ['Дохід', fmtMoney(metrics.revenue)],
                      ].map(([k, v]) => (
                        <tr key={k}>
                          <td style={{ color: '#718096' }}>{k}</td>
                          <td><strong>{v}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="card">
                  <div className="card-title">Формули розділу 2.2.3</div>
                  <div className="formula-block">
                    <div>CTR = C / I × 100 = <strong>{metrics.clicks} / {metrics.impressions} × 100 = {fmt(metrics.ctr)}%</strong></div>
                    <div>CVR = V / C × 100 = <strong>{metrics.conversions} / {metrics.clicks} × 100 = {fmt(metrics.cvr)}%</strong></div>
                    <div>CPC = Cost / C = <strong>{fmtMoney(metrics.cost)} / {metrics.clicks} = {fmtMoney(metrics.cpc)}</strong></div>
                    <div>CPA = Cost / V = <strong>{fmtMoney(metrics.cost)} / {metrics.conversions} = {fmtMoney(metrics.cpa)}</strong></div>
                    <div>ROI = (Rev − Cost) / Cost × 100 = <strong>{fmt(metrics.roi)}%</strong></div>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}
