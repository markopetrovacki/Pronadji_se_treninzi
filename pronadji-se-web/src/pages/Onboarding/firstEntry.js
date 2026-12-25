// Kada se novom korisniku otvara prvi unos.
const SKIPPED = 'prvi_unos_preskocen'

export const isBlank = ({ profile, measurements }) =>
  !measurements.length && !profile.goal && !profile.birth_date && !profile.figure && !profile.height_cm

/** Ko ga napusti, ne vraćamo ga ponovo dok ne zatvori browser. */
export const wasSkipped = () => sessionStorage.getItem(SKIPPED) === 'da'
export const markSkipped = () => sessionStorage.setItem(SKIPPED, 'da')
