import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { useAuth } from './auth.jsx'
import { getUnread } from './messagesApi.js'
import { useInterval } from './useInterval.js'

const NONE = { messages: 0, notifications: 0, trainer_messages: 0, trainer_notifications: 0 }
const EVERY = 60_000

const UnreadContext = createContext(null)

/** Broj nepročitanih poruka i obaveštenja, za oznake u menijima. Osvežava se jednom u minutu. */
export function UnreadProvider({ children }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [unread, setUnread] = useState(NONE)
  const userId = user?.id

  const refreshUnread = useCallback(async () => {
    if (!userId) return setUnread(NONE)
    // Oznaka nije toliko važna da bi se zbog nje prikazivala greška
    await getUnread().then(setUnread, () => {})
  }, [userId])

  // I pri prelasku na drugu stranicu, da broj ne kasni
  useEffect(() => { refreshUnread() }, [refreshUnread, pathname])
  useInterval(refreshUnread, EVERY)

  const value = useMemo(() => ({ unread, refreshUnread }), [unread, refreshUnread])
  return <UnreadContext value={value}>{children}</UnreadContext>
}

export const useUnread = () => use(UnreadContext)
