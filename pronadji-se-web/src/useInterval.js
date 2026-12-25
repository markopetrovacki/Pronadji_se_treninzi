import { useEffect, useRef } from 'react'

/** Ponavlja `run` na zadati broj milisekundi, samo dok je kartica sajta otvorena ispred korisnika. */
export function useInterval(run, every) {
  const latest = useRef(run)
  useEffect(() => { latest.current = run })
  useEffect(() => {
    const check = () => { if (!document.hidden) latest.current() }
    const timer = setInterval(check, every)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [every])
}
