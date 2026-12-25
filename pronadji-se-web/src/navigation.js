// Linkovi koje koriste i header i footer. Menjaju se samo ovde.
export const PAGES = [
  { to: '/', label: 'Početna' },
  { to: '/moj-plan', label: 'Moj plan' },
  { to: '/treneri', label: 'Treneri' },
  { to: '/blog', label: 'Blog' },
  { to: '/o-nama', label: 'O nama' },
]

export const SPORTS = [
  { to: '/sportovi/teretana', label: 'Treninzi u teretani', text: 'Vežbe, oprema i bonton', color: '#0088ff' },
  { to: '/sportovi/kod-kuce', label: 'Treninzi kod kuće', text: 'Bez opreme, iz dnevne sobe', color: '#2ecc71' },
  { to: '/sportovi/street-workout', label: 'Street Workout', text: 'Park, šipke i sopstvena težina', color: '#a56cbd' },
  { to: '/sportovi/trcanje', label: 'Trčanje', text: 'Od prvog kilometra do maratona', color: '#997c00' },
]

/** Stavke korisničkog menija. Trenerski panel vide samo treneri. */
export const userLinks = (user) => [
  { to: '/moj-profil', label: 'Moj profil' },
  { to: '/moj-plan', label: 'Moj plan' },
  { to: '/poruke', label: 'Poruke' },
  { to: '/moji-zahtevi', label: 'Moji zahtevi' },
  ...(user.is_trainer ? [{ to: '/trener', label: 'Trenerski panel' }] : []),
  { to: '/podesavanja', label: 'Podešavanja' },
]

// Upiši adrese kada napraviš profile. Dok su prazne, oznaka se vidi, ali nije link.
export const SOCIAL = [
  { short: 'FB', name: 'Facebook', url: '' },
  { short: 'IG', name: 'Instagram', url: '' },
  { short: 'YT', name: 'YouTube', url: '' },
]
