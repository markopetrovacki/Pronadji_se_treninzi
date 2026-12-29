// Pozivi backenda za poruke i obaveštenja.
import { api } from './api.js'

const post = (path, body) => api(path, { method: 'POST', body })

// ---------- PORUKE ----------

/** asTrainer: razgovori u kojima sam trener, inače oni u kojima sam klijent */
export const getConversations = (asTrainer) => api(`/conversations?as_trainer=${asTrainer}`)
/** Vraća postojeći razgovor sa tom osobom ili otvara novi */
export const openConversation = (collaborationId) =>
  post('/conversations', { collaboration_id: collaborationId })

export const MESSAGES_PAGE = 50
/** Poslednje poruke, a sa beforeId one pre nje. Redom od najstarije. */
export const getMessages = (id, beforeId) =>
  api(`/conversations/${id}/messages?limit=${MESSAGES_PAGE}${beforeId ? `&before_id=${beforeId}` : ''}`)
export const sendMessage = (id, body) => post(`/conversations/${id}/messages`, { body })
export const markConversationRead = (id) => post(`/conversations/${id}/read`)
export const blockConversation = (id) => post(`/conversations/${id}/block`)
export const unblockConversation = (id) => api(`/conversations/${id}/block`, { method: 'DELETE' })

// ---------- RAZGOVOR SA TIMOM SAJTA ----------

export const getTeamMessages = (beforeId) =>
  api(`/support/messages?limit=${MESSAGES_PAGE}${beforeId ? `&before_id=${beforeId}` : ''}`)
/** Prva poruka sama otvara razgovor. */
export const writeToTeam = (body) => post('/support/messages', { body })
export const markTeamRead = () => post('/support/read')

// ---------- OBAVEŠTENJA ----------

export const NOTIFICATIONS_PAGE = 30
export const getNotifications = (asTrainer, { onlyUnread = false, offset = 0, limit = NOTIFICATIONS_PAGE } = {}) =>
  api(`/notifications?as_trainer=${asTrainer}&only_unread=${onlyUnread}&limit=${limit}&offset=${offset}`)
export const readNotification = (id) => post(`/notifications/${id}/read`)
export const readAllNotifications = (asTrainer) => post(`/notifications/read-all?as_trainer=${asTrainer}`)
/** { messages, notifications, trainer_messages, trainer_notifications } */
export const getUnread = () => api('/notifications/unread')

// ---------- EMAIL OBAVEŠTENJA ----------

export const getEmailSettings = () => api('/notifications/settings')
export const updateEmailSettings = (changes) =>
  api('/notifications/settings', { method: 'PATCH', body: changes })
