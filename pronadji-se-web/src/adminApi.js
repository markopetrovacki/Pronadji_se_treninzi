// Pozivi backenda za admin deo: objave, odobravanje, parkovi i pitanja korisnika.
import { api } from './api.js'
import { nullIfMissing, query } from './request.js'

const send = (method) => (path, body) => api(path, { method, body })
const [post, put, patch, remove] = ['POST', 'PUT', 'PATCH', 'DELETE'].map(send)

/** { reviews, certificates, parks, questions, feedback }: koliko čega čeka */
export const getAdminSummary = () => api('/admin/summary')

// ---------- OBJAVE (administrator i osobe sa pravom pisanja) ----------

export const POSTS_PAGE = 20
/** Administrator dobija sve objave, a autor samo svoje. filters: { status, search, offset } */
export const getEditorPosts = (filters) => api(`/editor/posts${query({ limit: POSTS_PAGE, ...filters })}`)
/** Objava za uređivanje, ili null ako ne postoji ili je tuđa. */
export const getEditorPost = (id) => nullIfMissing(api(`/editor/posts/${id}`))
export const createPost = (data) => post('/editor/posts', data)
/** Šalju se samo polja koja se menjaju. */
export const updatePost = (id, changes) => patch(`/editor/posts/${id}`, changes)
/** Šalje sliku za objavu i vraća { url }. */
export const addPostImage = (image) => post('/editor/posts/images', image)
export const deletePost = (id) => remove(`/editor/posts/${id}`)
export const setFeatured = (id, featured) => patch(`/admin/posts/${id}/featured`, { is_featured: featured })

export const findUsers = (search) => api(`/admin/users${query({ search, limit: 10 })}`)
export const getWriters = () => api('/admin/users?only_writers=true&limit=100')
export const setWritingRight = (id, allowed) => patch(`/admin/users/${id}/writing-right`, { can_write_posts: allowed })

// ---------- KORISNICI ----------

export const getClosedUsers = () => api('/admin/users?only_closed=true&limit=100')
/** Razlog stiže korisniku na email. */
export const closeAccount = (id, reason) => post(`/admin/users/${id}/close`, { reason })
export const reopenAccount = (id) => post(`/admin/users/${id}/reopen`)

// ---------- ODOBRAVANJE ----------
// status: pending | approved | rejected

export const getReviewsToCheck = (status) => api(`/admin/reviews?status=${status}`)
export const decideReview = (id, approve) => post(`/admin/reviews/${id}/decision`, { approve })
export const getCertificates = (status) => api(`/admin/certificates?status=${status}`)
export const decideCertificate = (id, approve) => post(`/admin/certificates/${id}/decision`, { approve })

export const PARKS_PAGE_SIZE = 50
export const getAdminParks = (status, offset = 0) =>
  api(`/admin/parks${query({ status, limit: PARKS_PAGE_SIZE, offset })}`)
export const decidePark = (id, approve) => post(`/admin/parks/${id}/decision`, { approve })
/** Bez id pravi nov park, koji je odmah javan. */
export const savePark = (id, data) => (id ? put(`/admin/parks/${id}`, data) : post('/admin/parks', data))

export const deleteParkImage = (id, url) => remove(`/admin/parks/${id}/images${query({ url })}`)

// ---------- PITANJA KORISNIKA ----------

export const getQuestions = () => api('/admin/support?limit=100')
export const getQuestionMessages = (id, beforeId) =>
  api(`/admin/support/${id}/messages${query({ before_id: beforeId })}`)
export const answerQuestion = (id, body) => post(`/admin/support/${id}/messages`, { body })
export const markQuestionRead = (id) => post(`/admin/support/${id}/read`)

export const FEEDBACK_PAGE = 50
export const getFeedback = (offset = 0) => api(`/admin/feedback${query({ limit: FEEDBACK_PAGE, offset })}`)
export const deleteFeedback = (id) => remove(`/admin/feedback/${id}`)
