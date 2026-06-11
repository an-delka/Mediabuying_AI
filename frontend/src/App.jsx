import { useState } from 'react'
import { Sidebar } from './components/Sidebar'
import { Dashboard } from './components/pages/Dashboard'
import { Campaigns } from './components/pages/Campaigns'
import { Analytics } from './components/pages/Analytics'
import { Predictions } from './components/pages/Predictions'
import { Fraud } from './components/pages/Fraud'
import { Recommendations } from './components/pages/Recommendations'
import { Events } from './components/pages/Events'

export function App() {
  const [page, setPage]         = useState('dashboard')
  const [analyticsId, setAnalyticsId] = useState(null)

  const navigate = (id, payload) => {
    if (id === 'analytics' && payload) setAnalyticsId(payload)
    setPage(id)
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard':       return <Dashboard onNavigate={navigate} />
      case 'campaigns':       return <Campaigns onNavigate={navigate} />
      case 'analytics':       return <Analytics preselect={analyticsId} />
      case 'predictions':     return <Predictions />
      case 'fraud':           return <Fraud />
      case 'recommendations': return <Recommendations />
      case 'events':          return <Events />
default:                return <Dashboard onNavigate={navigate} />
    }
  }

  return (
    <>
      <Sidebar active={page} onNavigate={navigate} />
      <main className="main-content">
        {renderPage()}
      </main>
    </>
  )
}
