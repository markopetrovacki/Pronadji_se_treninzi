// Pozivi backenda za trenere, zahteve za saradnju i utiske.
import { api } from './api.js'
import { nullIfMissing, query } from './request.js'

const post = (path, body) => api(path, { method: 'POST', body })

// ---------- TRENERI ----------

/** Prazni filteri se ne šalju. Vraća { total, items } */
export const getTrainers = (filters) => api(`/trainers${query(filters)}`)
export const getTrainersSummary = () => api('/trainers/summary')

/** Trener, ili null ako ne postoji ili se više ne prikazuje. */
export const getTrainer = (id) =>
  (/^\d{1,15}$/.test(id) ? nullIfMissing(api(`/trainers/${id}`)) : Promise.resolve(null))

export const REVIEWS_PAGE = 20
export const getReviews = (trainerId, offset = 0) =>
  api(`/trainers/${trainerId}/reviews?limit=${REVIEWS_PAGE}&offset=${offset}`)

/** Sopstveni trenerski profil, samo za trenere */
export const getOwnTrainer = () => api('/trainer/profile')

// ---------- ZAHTEVI I SARADNJA ----------

export const getRequests = () => api('/collaboration-requests')
export const sendRequest = (data) => post('/collaboration-requests', data)
export const withdrawRequest = (id) => post(`/collaboration-requests/${id}/withdraw`)
/** share: cela nova lista onoga što trener sme da vidi */
export const updateRequestShare = (id, share) =>
  api(`/collaboration-requests/${id}`, { method: 'PATCH', body: { share } })
export const updateCollaboration = (data) => api('/collaboration', { method: 'PATCH', body: data })
export const endCollaboration = () => post('/collaboration/end')

// ---------- UTISCI ----------

/** Sve saradnje korisnika, i završene, sa njegovim utiskom */
export const getCollaborations = () => api('/collaborations')
export const saveReview = (collaborationId, data) =>
  api(`/collaborations/${collaborationId}/review`, { method: 'PUT', body: data })
export const deleteReview = (collaborationId) =>
  api(`/collaborations/${collaborationId}/review`, { method: 'DELETE' })
