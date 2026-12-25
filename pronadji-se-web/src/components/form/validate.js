// Provere polja. Svaka vraća tekst greške, ili undefined ako je polje u redu.
// Backend ponovo proverava sve; ovo je samo da korisnik odmah vidi grešku.

export const required = (value, message) => (value?.toString().trim() ? undefined : message)

export function email(value) {
  if (!value.trim()) return 'Upiši email adresu.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return 'Email adresa nije ispravna.'
}

export const PASSWORD_HELP = 'Najmanje 8 znakova, bar jedan broj'

export function newPassword(value) {
  if (value.length < 8) return 'Lozinka mora da ima najmanje 8 znakova.'
  if (!/\d/.test(value)) return 'Dodaj bar jedan broj.'
}

export function repeatedPassword(value, password) {
  if (!value) return 'Ponovi lozinku.'
  if (value !== password) return 'Lozinke se ne poklapaju'
}

/** Izbacuje polja bez greške, da prazan objekat znači „sve je u redu“. */
export const collect = (errors) =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
