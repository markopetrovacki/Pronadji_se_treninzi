import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth.jsx'

/** Stranica samo za prijavljene. Gost ide na prijavu, pa se posle vraća ovde. */
export default function RequireUser({ children }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (user === undefined) return <div style={{ minHeight: '60vh' }} />
  if (user === null) return <Navigate to={`/prijava?dalje=${pathname}`} replace />
  return children
}
