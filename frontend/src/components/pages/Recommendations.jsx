import { useEffect, useState } from 'react'
import { api } from '../../api'
import { CampaignSelect } from '../ui/CampaignSelect'
import { Spinner } from '../ui/Spinner'
import { ActionBadge, RiskBadge } from '../ui/Badge'

function fmt(n, d = 2) { return Number(n || 0).toFixed(d) }
function fmtMoney(n) { return '$' + fmt(n) }

export function Recommendations() {
  const [campaignId, setCampaignId] = useState('')
  const [data, setData]             = useState(null)
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    if (!campaignId) { setData(null); return }
    setLoading(true)
    api.getRecommendations(campaignId)
      .then((d) => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [campaignId])

  return (
    <>
      <div className="page-header">
        <h1>Рекомендації бюджету та ставок</h1>
        <p>Bidrec = EV·k·(1−F), S = α·ROI + β·CVR − γ·CPA − δ·F (FR-09, FR-10)</p>
      </div>

      <CampaignSelect value={campaignId} onChange={setCampaignId} />

      {loading && <Spinner />}

      {data && !loading && (
        <>
          <div className="formula-block card" style={{ marginBottom: 16 }}>
            <strong>Алгоритм (розділ 2.2.6):</strong><br />
            EV = p · Payout &nbsp;|&nbsp; Bidrec = EV · 0.85 · (1 − F)<br />
            S = 0.3·ROI + 0.3·CVR − 0.2·CPA − 0.2·F &nbsp;&nbsp;(бюджетне обмеження: Σcostᵢ ≤ B)
          </div>

          {data.length === 0 ? (
            <div className="alert alert-warning">Немає джерел трафіку для рекомендацій</div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Джерело трафіку</th>
                      <th>Дія</th>
                      <th>Рекомендована ставка</th>
                      <th>Fraud Risk</th>
                      <th>Ефективність (S)</th>
                      <th>Коментар</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((r, i) => (
                      <tr key={r.source_id}>
                        <td style={{ color: '#718096' }}>{i + 1}</td>
                        <td>
                          <strong>{r.source_name}</strong>
                          <div style={{ fontSize: 11, color: '#718096' }}>
                            p = {fmt(r.conversion_probability * 100, 1)}% &nbsp;|&nbsp; EV = {fmtMoney(r.expected_value)}
                          </div>
                        </td>
                        <td><ActionBadge action={r.budget_action} /></td>
                        <td>
                          <span style={{ fontWeight: 700, fontSize: 16, color: '#6366f1' }}>
                            {fmtMoney(r.recommended_bid)}
                          </span>
                        </td>
                        <td><RiskBadge score={r.fraud_score} /></td>
                        <td>
                          <span style={{
                            fontWeight: 700,
                            color: r.efficiency_score > 0.5 ? '#48bb78' : r.efficiency_score > 0 ? '#f6ad55' : '#fc8181'
                          }}>
                            {fmt(r.efficiency_score, 3)}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#a0aec0', maxWidth: 200 }}>{r.comment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
