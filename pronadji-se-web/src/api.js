const API_URL = import.meta.env.VITE_API_URL

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

/** Backend šalje grešku kao tekst ili kao listu neispravnih polja. */
function errorMessage(detail) {
  if (typeof detail === 'string') return detail
  return 'Proveri unete podatke i pokušaj ponovo.'
}

/**
 * Poziv backenda, na primer: await api('/auth/login', { method: 'POST', body: { email, password } })
 * Kolačić za prijavu browser šalje sam.
 */
export async function api(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      signal,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Server trenutno nije dostupan. Pokušaj ponovo za koji minut.', 0)
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(errorMessage(data?.detail), response.status)
  return data
}
