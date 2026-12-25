// Pomoć za pozive backenda.

/** { grad: 3, ime: '' } -> „?grad=3“; prazne vrednosti se preskaču */
export function query(values) {
  const filled = Object.entries(values).filter(([, value]) => value !== '' && value != null)
  return filled.length ? `?${new URLSearchParams(filled)}` : ''
}

/** Kad backend odgovori da nešto ne postoji, vraća null umesto greške. */
export const nullIfMissing = (request) =>
  request.catch((error) => {
    if (error.status === 404) return null
    throw error
  })
