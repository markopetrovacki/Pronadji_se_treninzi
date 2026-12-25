import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Učitavanje podataka: const { data, error, reload } = useLoad(() => getPlans(), 'planovi')
 * Kad se `key` promeni, učitava ponovo; stari podaci ostaju na ekranu dok ne stignu novi.
 */
export function useLoad(load, key) {
  const [state, setState] = useState({ data: null, error: '' })
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const id = ++latest.current
    try {
      const data = await load()
      // Ako je u međuvremenu krenulo novo učitavanje, ovaj odgovor je zastareo
      if (id === latest.current) setState({ data, error: '' })
    } catch (problem) {
      if (id === latest.current) setState((old) => ({ ...old, error: problem.message }))
    }
    // load se namerno ne prati: menja se pri svakom crtanju, a bitan je samo key
  }, [key])

  useEffect(() => {
    reload()
    return () => { latest.current += 1 }
  }, [reload])

  const setData = useCallback((data) => setState({ data, error: '' }), [])
  return { ...state, reload, setData }
}
