// Svi pozivi backenda za prijavu i registraciju.
import { api } from './api.js'

const post = (path, body) => api(path, { method: 'POST', body })

export const login = (email, password) => post('/auth/login', { email, password })

/** Pravi nalog i odmah prijavljuje korisnika. Email potvrđuje naknadno. */
export const register = (account) =>
  post('/auth/register', { ...account, accept_terms: true, accept_privacy: true })

/** Prijavljenom korisniku otvara trenerski profil i upisuje podatke o radu. */
export async function saveTrainer(data) {
  try {
    await post('/trainer/profile')
  } catch (error) {
    if (error.status !== 409) throw error // 409: profil je već otvoren, pa ga samo dopunjavamo
  }
  return api('/trainer/profile', { method: 'PATCH', body: data })
}

export const verifyEmail = (token) => post('/auth/verify-email', { token })
/** Novi link za potvrdu. Radi samo za prijavljenog korisnika. */
export const resendVerification = () => post('/auth/verify-email/send')
export const forgotPassword = (email) => post('/auth/forgot-password', { email })
export const resetPassword = (token, password) => post('/auth/reset-password', { token, password })

export const getCities = () => api('/cities')
export const getSpecialties = () => api('/specialties')

// ---------- GOOGLE ----------
// Google vraća korisnika na početnu stranu sa ?google=... (vidi pages/Auth/GoogleReturn.jsx),
// pa pre odlaska pamtimo gde treba da nastavi.

const NEXT_KEY = 'posle_google'

export const googleUrl = (acceptTerms) =>
  `${import.meta.env.VITE_API_URL}/auth/google/login${acceptTerms ? '?accept_terms=true' : ''}`

export const rememberNext = (path) => sessionStorage.setItem(NEXT_KEY, path)
export const rememberedNext = () => safePath(sessionStorage.getItem(NEXT_KEY))

/** Propušta samo adrese našeg sajta, da link ne bi mogao da odvede negde drugde. */
export const safePath = (path) => (/^\/(?![/\\])/.test(path ?? '') ? path : '')
