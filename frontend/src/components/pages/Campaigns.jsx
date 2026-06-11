import { useEffect, useState } from 'react'
import { api } from '../../api'
import { StatusBadge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'

function fmt(n, d = 2) { return Number(n).toFixed(d) }
function fmtMoney(n) { return '$' + fmt(n) }
function roiClass(roi) { return roi > 20 ? 'positive' : roi > 0 ? 'neutral' : 'negative' }

const EMPTY = { name: '', budget: '', status: 'ACTIVE', start_date: '2026-07-01', end_date: '2026-12-31' }

export function Campaigns({ onNavigate }) {
  const [campaigns, setCampaigns] = useState(null)
  const [showModal, setShowModal]   = useState(false)
  const [form, setForm]             = useState(EMPTY)
  const [saving, setSaving]         = useState(false)

  const load = () => api.getCampaigns().then(setCampaigns)
  useEffect(() => { load() }, [])

  const create = async () => {
    if (!form.name || !form.budget) return
    setSaving(true)
    await api.createCampaign({ ...form, budget: parseFloat(form.budget), user_id: 1 })
    setSaving(false)
    setShowModal(false)
    setForm(EMPTY)
    load()
  }

  const remove = async (id) => {
    if (!confirm('Видалити кампанію?')) return
    await api.deleteCampaign(id)
    load()
  }

  const goToAnalytics = (id) => onNavigate('analytics', id)

  if (!campaigns) return <Spinner />

  return (
    <>
      <div className="page-header">
        <div className="section-header">
          <div>
            <h1>Рекламні кампанії</h1>
            <p>Управління кампаніями (FR-01, FR-02, FR-03)</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Нова кампанія
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Назва</th>
                <th>Бюджет</th>
                <th>Витрачено</th>
                <th>Дохід</th>
                <th>ROI</th>
                <th>CTR</th>
                <th>Конверсії</th>
                <th>Статус</th>
                <th>Дії</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.campaign_id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{fmtMoney(c.budget)}</td>
                  <td>{fmtMoney(c.spent)}</td>
                  <td>{fmtMoney(c.revenue)}</td>
                  <td className={roiClass(c.roi)}>{fmt(c.roi)}%</td>
                  <td>{fmt(c.ctr, 2)}%</td>
                  <td>{c.conversions}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => goToAnalytics(c.campaign_id)}>
                        Деталі
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => remove(c.campaign_id)}>
                        ✕
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <Modal title="Нова рекламна кампанія" onClose={() => setShowModal(false)}>
          <div className="form-group">
            <label>Назва кампанії</label>
            <input
              placeholder="iGaming CPA UA Q3 2026"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Бюджет ($)</label>
              <input
                type="number" placeholder="5000"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Статус</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>ACTIVE</option>
                <option>PAUSED</option>
                <option>DRAFT</option>
              </select>
            </div>
            <div className="form-group">
              <label>Дата початку</label>
              <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Дата завершення</label>
              <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-primary" onClick={create} disabled={saving} style={{ flex: 1 }}>
              {saving ? 'Збереження…' : 'Створити'}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
              Скасувати
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
