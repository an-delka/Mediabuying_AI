import { useEffect, useState } from 'react'
import { api } from '../../api'

export function CampaignSelect({ value, onChange }) {
  const [campaigns, setCampaigns] = useState([])

  useEffect(() => {
    api.getCampaigns().then(setCampaigns).catch(console.error)
  }, [])

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <label>Оберіть кампанію</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Оберіть кампанію —</option>
        {campaigns.map((c) => (
          <option key={c.campaign_id} value={c.campaign_id}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  )
}
