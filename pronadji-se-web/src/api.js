const API_URL = import.meta.env.VITE_API_URL

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields // greške po nazivu polja
  }
}

/** Backend šalje grešku kao tekst ili kao listu neispravnih polja. */
function errorMessage(detail) {
  if (typeof detail === 'string') return detail
  return 'Proveri unete podatke i pokušaj ponovo.'
}

/** Iz liste grešaka uzima nazive polja, da ih forma oboji u crveno. */
function errorFields(detail) {
  if (!Array.isArray(detail)) return {}
  return Object.fromEntries(detail.map((item) => [item.loc?.at(-1), 'Proveri ovo polje.']))
}

/**
 * Poziv backenda, na primer: await api('/auth/login', { method: 'POST', body: { email, password } })
 * body može da bude i slika (Blob).
 * Kolačić za prijavu browser šalje sam.
 */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const file = body instanceof Blob
  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      signal,
      credentials: 'include',
      headers: body ? { 'Content-Type': file ? body.type : 'application/json' } : undefined,
      body: file ? body : body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Server trenutno nije dostupan. Pokušaj ponovo za koji minut.', 0)
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(errorMessage(data?.detail), response.status, errorFields(data?.detail))
  }
  return data
}
