// Kada se novom korisniku otvara prvi unos. Datum rođenja se ne gleda, jer se upisuje već pri registraciji.
const SKIPPED = 'prvi_unos_preskocen'

export const isBlank = ({ profile, measurements }) =>
  !measurements.length && !profile.goal && !profile.figure && !profile.height_cm

/** Ko ga napusti, ne vraćamo ga ponovo dok ne zatvori browser. */
export const wasSkipped = () => sessionStorage.getItem(SKIPPED) === 'da'
export const markSkipped = () => sessionStorage.setItem(SKIPPED, 'da')
