import { useSyncExternalStore } from 'react'

const query = window.matchMedia('(max-width: 767px)')

function subscribe(onChange) {
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Da li je ekran širine telefona. Koristi se samo kad CSS nije dovoljan. */
export const usePhone = () => useSyncExternalStore(subscribe, () => query.matches)
