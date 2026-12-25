import { useCallback, useEffect, useState } from 'react'
import { getCities } from '../../authApi.js'
import {
  getCollaboration, getGoals, getMeasurements, getPlans, getProfile, hasBodyConsent,
} from '../../profileApi.js'

/**
 * Svi podaci za stranice Moj profil i Istorija.
 * data je null dok se učitavaju; reload() ih osvežava posle svake izmene.
 */
export function useProfile() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    try {
      const [profile, measurements, goals, consent, plans, collaboration, cities] =
        await Promise.all([
          getProfile(), getMeasurements(), getGoals(), hasBodyConsent(), getPlans(),
          getCollaboration(), getCities(),
        ])
      setData({
        profile, measurements, goals, consent, plans, collaboration, cities,
        city: cities.find((city) => city.id === profile.city_id)?.name ?? null,
      })
      setError('')
    } catch (problem) {
      setError(problem.message)
    }
  }, [])

  useEffect(() => { reload() }, [reload])

  return { data, error, reload }
}
