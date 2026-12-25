import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'

const AuthContext = createContext(null)

/**
 * Pamti ko je prijavljen, za ceo sajt.
 * user: undefined dok proveravamo, null za gosta, inače podaci korisnika.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)

  const refresh = useCallback(async () => {
    try {
      setUser(await api('/auth/me'))
    } catch {
      setUser(null)
    }
  }, [])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const value = useMemo(() => ({ user, refresh, logout }), [user, refresh, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}

export const useAuth = () => use(AuthContext)
