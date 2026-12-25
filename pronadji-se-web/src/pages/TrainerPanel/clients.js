// Pomoćne funkcije za listu klijenata.
import { plain } from '../../text.js'
import { fullName } from '../../trainers.js'

export const needsAttention = (client) => client.attention.length > 0
/** Prvo oni kojima treba pažnja, a među njima oni koji najduže nisu trenirali */
export const attentionFirst = (clients) => clients.toSorted((a, b) =>
  b.attention.length - a.attention.length
  || (a.last_training_on ?? '').localeCompare(b.last_training_on ?? ''))

export const SORTS = {
  attention: ['Prvo oni kojima treba pažnja', attentionFirst],
  name: ['Po imenu', (clients) => clients.toSorted((a, b) => fullName(a).localeCompare(fullName(b), 'sr-Latn'))],
  newest: ['Najnoviji klijenti', (clients) => clients.toSorted((a, b) => b.started_at.localeCompare(a.started_at))],
  progress: ['Po napretku', (clients) => clients.toSorted((a, b) => (b.progress_pct ?? -1) - (a.progress_pct ?? -1))],
}

/** Traži po imenu, i bez kvačica */
export const matches = (client, search) =>
  plain(search).split(' ').filter(Boolean).every((word) => plain(fullName(client)).includes(word))
