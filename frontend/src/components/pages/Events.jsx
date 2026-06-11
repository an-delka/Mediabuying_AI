import { useEffect, useState } from 'react'
import { api } from '../../api'
import { CampaignSelect } from '../ui/CampaignSelect'
import { Spinner } from '../ui/Spinner'
import { Modal } from '../ui/Modal'

function fmt(n, d = 2) { return Number(n || 0).toFixed(d) }
function fmtMoney(n) { return '$' + fmt(n) }

const EMPTY = {
  source_id: '', event_date: new Date().toISOString().slice(0, 10),
  impressions: '', clicks: '', conversions: '', cost: '', revenue: ''
}

export function Events() {
  const [campaignId, setCampaignId] = useState('')
  const [sources, setSources]       = useState([])
  const [events, setEvents]         = useState(null)
  const [showModal, setShowModal]   = useState(false)
  const [form, setForm]             = useState(EMPTY)
  const [saving, setSaving]         = useState(false)
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    if (!campaignId) { setEvents(null); setSources([]); return }
    setLoading(true)
    Promise.all([api.getEvents(campaignId), api.getSources(campaignId)])
      .then(([evts, srcs]) => { setEvents(evts); setSources(srcs); setLoading(false) })
      .catch(() => setLoading(false))
  }, [campaignId])

  const create = async () => {
    if (!form.source_id || !form.impressions) return
    setSaving(true)
    await api.createEvent(campaignId, {
      ...form,
      source_id: parseInt(form.source_id),
      impressions: parseInt(form.impressions),
      clicks: parseInt(form.clicks || 0),
      conversions: parseInt(form.conversions || 0),
      cost: parseFloat(form.cost || 0),
      revenue: parseFloat(form.revenue || 0),
    })
    setSaving(false)
    setShowModal(false)
    setForm(EMPTY)
    api.getEvents(campaignId).then(setEvents)
  }

  const srcName = (id) => sources.find((s) => s.source_id === id)?.name || id

  return (
    <>
      <div className="page-header">
        <div className="section-header">
          <div>
            <h1>Рекламні події</h1>
            <p>Покази, кліки, конверсії по кампанії (FR-04)</p>
          </div>
          {campaignId && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Додати подію</button>
          )}
        </div>
      </div>

      <CampaignSelect value={campaignId} onChange={setCampaignId} />

      {loading && <Spinner />}

      {events && !loading && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Джерело</th>
                  <th>Покази</th>
                  <th>Кліки</th>
                  <th>CTR</th>
                  <th>Конверсії</th>
                  <th>CVR</th>
                  <th>Витрати</th>
                  <th>Дохід</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', color: '#718096' }}>Немає подій</td></tr>
                ) : events.map((e) => {
                  const ctr = e.impressions > 0 ? (e.clicks / e.impressions * 100) : 0
                  const cvr = e.clicks > 0 ? (e.conversions / e.clicks * 100) : 0
                  return (
                    <tr key={e.event_id}>
                      <td>{e.event_date}</td>
                      <td>{srcName(e.source_id)}</td>
                      <td>{e.impressions.toLocaleString()}</td>
                      <td>{e.clicks.toLocaleString()}</td>
                      <td>{fmt(ctr)}%</td>
                      <td>{e.conversions}</td>
                      <td>{fmt(cvr)}%</td>
                      <td>{fmtMoney(e.cost)}</td>
                      <td className={e.revenue > e.cost ? 'positive' : 'negative'}>{fmtMoney(e.revenue)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <Modal title="Додати рекламну подію" onClose={() => setShowModal(false)}>
          <div className="form-group">
            <label>Джерело трафіку</label>
            <select value={form.source_id} onChange={(e) => setForm({ ...form, source_id: e.target.value })}>
              <option value="">— оберіть —</option>
              {sources.map((s) => <option key={s.source_id} value={s.source_id}>{s.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Дата</label>
            <input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
          </div>
          <div className="form-grid">
            {['impressions', 'clicks', 'conversions'].map((field) => (
              <div className="form-group" key={field}>
                <label>{{ impressions: 'Покази', clicks: 'Кліки', conversions: 'Конверсії' }[field]}</label>
                <input type="number" value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
              </div>
            ))}
            {['cost', 'revenue'].map((field) => (
              <div className="form-group" key={field}>
                <label>{{ cost: 'Витрати ($)', revenue: 'Дохід ($)' }[field]}</label>
                <input type="number" step="0.01" value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-primary" onClick={create} disabled={saving} style={{ flex: 1 }}>
              {saving ? 'Збереження…' : 'Додати'}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Скасувати</button>
          </div>
        </Modal>
      )}
    </>
  )
}
