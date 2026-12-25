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

// ---------- PODEŠAVANJA NALOGA ----------

/** { has_password, google_connected } */
export const getSecurity = () => api('/auth/security')
export const changePassword = (current, password) =>
  post('/auth/change-password', { current_password: current, new_password: password })
export const logoutEverywhere = () => post('/auth/logout-all')
/** password: prazno samo za nalog koji se prijavljuje isključivo preko Google-a */
export const deleteAccount = (email, password) =>
  post('/auth/delete-account', { confirm_email: email, password: password || null })
/** Sve što sajt čuva o korisniku */
export const getMyData = () => api('/auth/my-data')

export const getCities = () => api('/cities')
export const getSpecialties = () => api('/specialties')

// ---------- GOOGLE ----------
// Google vraća korisnika na početnu stranu sa ?google=... (vidi pages/Auth/GoogleReturn.jsx),
// pa pre odlaska pamtimo gde treba da nastavi.

const NEXT_KEY = 'posle_google'

export const googleUrl = (acceptTerms) =>
  `${import.meta.env.VITE_API_URL}/auth/google/login${acceptTerms ? '?accept_terms=true' : ''}`

/** Povezuje Google sa nalogom na koji je korisnik već prijavljen */
export const googleLinkUrl = `${import.meta.env.VITE_API_URL}/auth/google/link`

export const rememberNext = (path) => sessionStorage.setItem(NEXT_KEY, path)
export const rememberedNext = () => safePath(sessionStorage.getItem(NEXT_KEY))

/** Propušta samo adrese našeg sajta, da link ne bi mogao da odvede negde drugde. */
export const safePath = (path) => (/^\/(?![/\\])/.test(path ?? '') ? path : '')
