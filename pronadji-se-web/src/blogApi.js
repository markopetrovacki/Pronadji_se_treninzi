// Pozivi backenda za blog i sačuvane objave.
import { api } from './api.js'
import { nullIfMissing, query } from './request.js'

/** Prazni filteri se ne šalju. Vraća { total, items } */
export const getPosts = (filters, options) => api(`/posts${query(filters)}`, options)

/** Cela objava, ili null ako ne postoji. */
export const getPost = (slug) => nullIfMissing(api(`/posts/${encodeURIComponent(slug)}`))

export const getSavedPosts = (limit) => api(`/saved-posts?limit=${limit}`)
export const savePost = (id) => api(`/saved-posts/${id}`, { method: 'PUT' })
export const unsavePost = (id) => api(`/saved-posts/${id}`, { method: 'DELETE' })
