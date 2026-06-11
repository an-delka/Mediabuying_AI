import { useEffect, useState } from 'react'
import { api } from '../../api'
import { CampaignSelect } from '../ui/CampaignSelect'
import { Spinner } from '../ui/Spinner'
import { RiskBadge } from '../ui/Badge'

function fmt(n, d = 2) { return Number(n || 0).toFixed(d) }

function Indicator({ label, value, weight, active }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '10px 0', borderBottom: '1px solid #1a2035'
    }}>
      <div>
        <div style={{ fontSize: 13 }}>{label}</div>
        <div style={{ fontSize: 11, color: '#718096' }}>ω = {weight}</div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 20, color: active ? '#fc8181' : '#48bb78' }}>
          {active ? '✗' : '✓'}
        </div>
        <div style={{ fontSize: 11, color: '#718096' }}>aᵢ = {active ? 1 : 0}</div>
      </div>
    </div>
  )
}

export function Fraud() {
  const [campaignId, setCampaignId] = useState('')
  const [data, setData]             = useState(null)
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    if (!campaignId) { setData(null); return }
    setLoading(true)
    api.getFraud(campaignId)
      .then((d) => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [campaignId])

  return (
    <>
      <div className="page-header">
        <h1>Виявлення фродового трафіку</h1>
        <p>F = Σωᵢaᵢ, Fcrit = 0.7 (HIGH fraud) — FR-08, формула 2.4</p>
      </div>

      <CampaignSelect value={campaignId} onChange={setCampaignId} />

      {loading && <Spinner />}

      {data && !loading && (
        <>
          {data.length === 0 ? (
            <div className="alert alert-warning">Немає даних по джерелах трафіку</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
              {data.map((src) => {
                const score = src.fraud_score
                const color = score >= 0.7 ? '#fc8181' : score >= 0.4 ? '#f6ad55' : '#48bb78'
                const pct   = Math.round(score * 100)
                return (
                  <div key={src.source_id} className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div>
                        <div className="card-title" style={{ marginBottom: 2 }}>{src.source_name}</div>
                        <div style={{ fontSize: 11, color: '#718096' }}>ID {src.source_id}</div>
                      </div>
                      <RiskBadge score={score} />
                    </div>

                    <div style={{ textAlign: 'center', marginBottom: 12 }}>
                      <div style={{ fontSize: 42, fontWeight: 800, color }}>{pct}%</div>
                      <div style={{ fontSize: 12, color: '#718096' }}>Fraud Score (F)</div>
                    </div>

                    <div className="progress-bar" style={{ marginBottom: 12 }}>
                      <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                    </div>

                    <Indicator label="CTR аномалія (>40%)"     weight="0.35" active={src.indicators.ctr_anomaly} />
                    <Indicator label="CVR занизький (<0.1%)"   weight="0.25" active={src.indicators.low_cvr} />
                    <Indicator label="CPC одноманітний"        weight="0.25" active={src.indicators.uniform_cpc} />
                    <Indicator label="Витрати без конверсій"   weight="0.15" active={src.indicators.zero_conversions} />

                    <div className="formula-block" style={{ marginTop: 12, fontSize: 12 }}>
                      F = 0.35·{src.indicators.ctr_anomaly ? 1 : 0} + 0.25·{src.indicators.low_cvr ? 1 : 0} + 0.25·{src.indicators.uniform_cpc ? 1 : 0} + 0.15·{src.indicators.zero_conversions ? 1 : 0} = <strong style={{ color }}>{fmt(score)}</strong>
                    </div>

                    {score >= 0.7 && (
                      <div className="alert alert-danger" style={{ marginTop: 8 }}>
                        ⚠ HIGH FRAUD — рекомендується заблокувати джерело
                      </div>
                    )}
                    {score >= 0.4 && score < 0.7 && (
                      <div className="alert alert-warning" style={{ marginTop: 8 }}>
                        ⚠ MEDIUM RISK — посилений моніторинг
                      </div>
                    )}
                    {score < 0.4 && (
                      <div className="alert alert-success" style={{ marginTop: 8 }}>
                        ✓ LOW RISK — трафік якісний
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </>
  )
}
