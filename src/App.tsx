import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAppState } from './lib/store'
import Dashboard from './pages/Dashboard'
import Onboarding from './pages/Onboarding'
import AddTransaction from './pages/AddTransaction'
import Buckets from './pages/Buckets'
import Reports from './pages/Reports'
import ImportCsv from './pages/ImportCsv'
import Activity from './pages/Activity'
import Settings from './pages/Settings'
import Transfer from './pages/Transfer'

export default function App() {
  const state = useAppState()
  const location = useLocation()
  if (!state.onboarded && location.pathname !== '/onboarding' && location.pathname !== '/buckets') {
    return <Navigate to="/onboarding" replace />
  }
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/add" element={<AddTransaction />} />
      <Route path="/edit/:kind/:id" element={<AddTransaction />} />
      <Route path="/buckets" element={<Buckets />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/import" element={<ImportCsv />} />
      <Route path="/activity" element={<Activity />} />
      <Route path="/transfer" element={<Transfer />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
