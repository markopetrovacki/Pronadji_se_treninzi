// Pozivi backenda za profil, merenja i ciljeve.
import { api } from './api.js'

export const getProfile = () => api('/profile')
export const updateProfile = (changes) => api('/profile', { method: 'PATCH', body: changes })
export const saveAvatar = (image) => api('/profile/avatar', { method: 'PUT', body: image })
export const deleteAvatar = () => api('/profile/avatar', { method: 'DELETE' })

// ---------- MERENJA ----------

export const PAGE_SIZE = 100
export const getMeasurements = (offset = 0) =>
  api(`/measurements?limit=${PAGE_SIZE}&offset=${offset}`)

/** Sa id menja postojeće merenje, a bez njega pravi novo. */
export const saveMeasurement = (data, id) =>
  api(id ? `/measurements/${id}` : '/measurements', { method: id ? 'PATCH' : 'POST', body: data })
export const deleteMeasurement = (id) => api(`/measurements/${id}`, { method: 'DELETE' })

/** Bez ove saglasnosti backend ne čuva telesne podatke. */
export const getBodyConsent = async () =>
  (await api('/consents')).find((consent) => consent.type === 'body_data') ?? null
export const hasBodyConsent = async () => (await getBodyConsent()) !== null
export const grantBodyConsent = () => api('/consents/body-data', { method: 'PUT' })
/** Uz saglasnost se trajno brišu i svi telesni podaci. */
export const withdrawBodyConsent = () =>
  api('/consents/body-data?delete_measurements=true', { method: 'DELETE' })

// ---------- CILJEVI ----------

export const getGoals = () => api('/goals')
export const createGoal = (data) => api('/goals', { method: 'POST', body: data })
export const updateGoal = (id, data) => api(`/goals/${id}`, { method: 'PATCH', body: data })
export const deleteGoal = (id) => api(`/goals/${id}`, { method: 'DELETE' })

// ---------- PLAN I TRENER ----------

export const getPlans = () => api('/plans')

/** Trenutni trener, ili null ako ga korisnik nema. */
export const getCollaboration = () =>
  api('/collaboration').catch((error) => {
    if (error.status === 404) return null
    throw error
  })
