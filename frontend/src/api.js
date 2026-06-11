const BASE = ''

async function get(url) {
  const r = await fetch(BASE + url)
  if (!r.ok) throw new Error(`GET ${url} → ${r.status}`)
  return r.json()
}

async function post(url, body) {
  const r = await fetch(BASE + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`POST ${url} → ${r.status}`)
  return r.json()
}

async function del(url) {
  const r = await fetch(BASE + url, { method: 'DELETE' })
  if (!r.ok) throw new Error(`DELETE ${url} → ${r.status}`)
  return r.json()
}

export const api = {
  // Campaigns
  getCampaigns:        ()     => get('/api/campaigns'),
  createCampaign:      (data) => post('/api/campaigns', data),
  deleteCampaign:      (id)   => del(`/api/campaigns/${id}`),

  // Per-campaign analytics
  getMetrics:          (id)   => get(`/api/campaigns/${id}/metrics`),
  getPredict:          (id)   => get(`/api/campaigns/${id}/predict`),
  getFraud:            (id)   => get(`/api/campaigns/${id}/fraud`),
  getRecommendations:  (id)   => get(`/api/campaigns/${id}/recommendations`),

  // Sub-resources
  getOffers:           (id)   => get(`/api/campaigns/${id}/offers`),
  createOffer:         (id, d) => post(`/api/campaigns/${id}/offers`, d),
  getSources:          (id)   => get(`/api/campaigns/${id}/sources`),
  createSource:        (id, d) => post(`/api/campaigns/${id}/sources`, d),
  getEvents:           (id)   => get(`/api/campaigns/${id}/events`),
  createEvent:         (id, d) => post(`/api/campaigns/${id}/events`, d),
}
