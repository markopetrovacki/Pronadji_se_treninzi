// Pozivi backenda za trenerski panel. Plan klijenta je u planApi.js (clientPlan).
import { api } from './api.js'

const post = (path, body) => api(path, { method: 'POST', body })
const client = (id) => `/trainer/clients/${id}`

/** Broj klijenata i zahteva, za meni i pregled */
export const getSummary = () => api('/trainer/summary')

// ---------- ZAHTEVI ----------

export const REQUESTS_PAGE = 20
export const getTrainerRequests = (status, offset = 0) =>
  api(`/trainer/requests?status=${status}&limit=${REQUESTS_PAGE}&offset=${offset}`)
/** Vraća zahtev i beleži da ga je trener pogledao; to vidi i korisnik */
export const openRequest = (id) => post(`/trainer/requests/${id}/seen`)
export const acceptRequest = (id) => post(`/trainer/requests/${id}/accept`)
export const rejectRequest = (id, reply) => post(`/trainer/requests/${id}/reject`, { reply })

// ---------- KLIJENTI ----------
// id je broj saradnje, a ne korisnika

export const getClients = () => api('/trainer/clients')
export const getClient = (id) => api(client(id))
export const getFormerClients = () => api('/trainer/former-clients?limit=100')
export const endClient = (id) => post(`${client(id)}/end`)
export const getClientGoals = (id) => api(`${client(id)}/goals`)
export const getClientMeasurements = (id) => api(`${client(id)}/measurements?limit=100`)
export const addClientMeasurement = (id, data) => post(`${client(id)}/measurements`, data)

// ---------- BELEŠKE ----------

export const getNotes = (id) => api(`${client(id)}/notes`)
export const addNote = (id, body) => post(`${client(id)}/notes`, { body })
export const deleteNote = (id, noteId) => api(`${client(id)}/notes/${noteId}`, { method: 'DELETE' })

// ---------- TERMINI ----------

const period = (from, to) =>
  new URLSearchParams({ date_from: new Date(from).toISOString(), date_to: new Date(to).toISOString() })

/** Termini u periodu od najviše 100 dana. from, to: Date ili „2026-12-25T00:00“ */
export const getAppointments = (from, to) => api(`/trainer/appointments?${period(from, to)}`)
export const addAppointment = (clientId, data) => post(`${client(clientId)}/appointments`, data)
export const updateAppointment = (id, data) =>
  api(`/trainer/appointments/${id}`, { method: 'PUT', body: data })
export const cancelAppointment = (id) => post(`/trainer/appointments/${id}/cancel`)
export const finishAppointment = (id) => post(`/trainer/appointments/${id}/done`)

/** Termini iz ugla klijenta */
export const getMyAppointments = (from, to) => api(`/appointments?${period(from, to)}`)
export const confirmMyAppointment = (id) => post(`/appointments/${id}/confirm`)
export const cancelMyAppointment = (id) => post(`/appointments/${id}/cancel`)

// ---------- TRENERSKI PROFIL ----------

export const updateTrainer = (data) => api('/trainer/profile', { method: 'PATCH', body: data })
export const saveWorkingHours = (hours) =>
  api('/trainer/profile/working-hours', { method: 'PUT', body: hours })
export const addCertificate = (data) => post('/trainer/profile/certificates', data)
export const deleteCertificate = (id) =>
  api(`/trainer/profile/certificates/${id}`, { method: 'DELETE' })
