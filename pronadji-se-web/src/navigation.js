// Linkovi koje koriste i header i footer. Menjaju se samo ovde.
// „Moj plan“ je uputstvo za sve, a kalendar sa treninzima je u korisničkom meniju.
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

export const totalUnread = (unread) => Object.values(unread).reduce((all, number) => all + number, 0)

/** Dok je false, posetioci na blogu vide „Uskoro“, a administratori i autori pravi blog. Kad objave budu spremne, upiši true. */
export const BLOG_READY = false

/** Stranice naloga: u korisničkom meniju i u traci na vrhu tih stranica. badge: broj nepročitanog */
export const accountLinks = (unread) => [
  { to: '/poruke', label: 'Poruke', badge: unread.messages + unread.notifications },
  { to: '/moji-zahtevi', label: 'Moji zahtevi' },
  { to: '/sacuvane-objave', label: 'Sačuvane objave' },
  { to: '/podrska', label: 'Pitaj tim' },
  { to: '/podesavanja', label: 'Podešavanja' },
]

/** Korisnički meni po grupama, između kojih je linija. Trenerski panel vide samo treneri, a admin deo administratori i autori objava. */
export const userMenu = (user, unread) => [
  [
    { to: '/moj-profil', label: 'Moj profil' },
    { to: '/moj-plan/kalendar', label: 'Moj plan treninga' },
  ],
  accountLinks(unread),
  [
    ...(user.is_trainer ? [{ to: '/trener', label: 'Trenerski panel', badge: unread.trainer_messages + unread.trainer_notifications }] : []),
    ...(user.is_admin ? [{ to: '/admin', label: 'Admin deo' }] : user.can_write_posts ? [{ to: '/admin/objave', label: 'Pisanje objava' }] : []),
  ],
].filter((group) => group.length)

/** Linkovi na dnu footera */
export const LEGAL = [
  { to: '/politika-privatnosti', label: 'Politika privatnosti' },
  { to: '/uslovi-koriscenja', label: 'Uslovi korišćenja' },
]

/** Kontakt adresa sajta, prikazuje se u footeru */
export const EMAIL = 'pronadji.se.treninzi@gmail.com'

// Upiši adrese kada napraviš profile. Dok su prazne, oznaka se vidi, ali nije link.
export const SOCIAL = [
  { short: 'FB', name: 'Facebook', url: '' },
  { short: 'IG', name: 'Instagram', url: '' },
  { short: 'YT', name: 'YouTube', url: '' },
]
