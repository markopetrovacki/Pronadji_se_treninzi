/**
 * Video uputstva na stranici Moj plan. Redosled u listi je redosled na sajtu.
 *
 * video:    YouTube link, npr. 'https://www.youtube.com/watch?v=...'
 *           ili tvoj snimak iz foldera public/video, npr. '/video/uputstvo.mp4'
 *           Dok je prazno, na sajtu piše „Video uskoro stiže“.
 * duration: trajanje, npr. '7:30'
 * poster:   slika pre puštanja, iz foldera public/slike
 * chapters: [od kog trenutka, naziv]. Klik na poglavlje pušta video od tog trenutka.
 *
 * Novi video: kopiraj jedan blok { ... }, i promeni podatke. Video koji ti ne treba samo obriši.
 */
export const VIDEOS = [
  {
    title: 'Kako funkcioniše Pronađi se',
    video: '',
    duration: '',
    poster: '/slike/moj-plan.webp',
    chapters: [
      ['0:00', 'Pravljenje naloga'],
      ['0:40', 'Lični podaci'],
      ['1:40', 'Telesna merenja'],
      ['2:40', 'Pravljenje plana treninga'],
      ['3:40', 'Upis odrađenog treninga'],
      ['4:30', 'Dijagrami napretka'],
      ['5:20', 'Nova merenja na 1–3 meseca'],
      ['6:10', 'Praćenje statistike'],
    ],
  },
  {
    title: 'Napravi svoj plan treninga',
    video: '',
    duration: '',
    poster: '/slike/teretana.webp',
    chapters: [
      ['0:00', 'Gotov plan ili svoj plan'],
      ['0:45', 'Vežbe, serije i ponavljanja'],
      ['1:45', 'Raspored po danima'],
      ['2:30', 'Premeštanje treninga'],
    ],
  },
  {
    title: 'Upiši trening i prati napredak',
    video: '',
    duration: '',
    poster: '/slike/zagrevanje.webp',
    chapters: [
      ['0:00', 'Otvaranje današnjeg treninga'],
      ['0:30', 'Upis serija i kilograma'],
      ['1:30', 'Statistika na profilu'],
      ['2:15', 'Istorija merenja'],
    ],
  },
  {
    title: 'Rad sa ličnim trenerom',
    video: '',
    duration: '',
    poster: '/slike/street-benefiti.webp',
    chapters: [
      ['0:00', 'Izbor trenera'],
      ['0:40', 'Slanje zahteva'],
      ['1:20', 'Šta trener sme da vidi'],
      ['2:00', 'Zajednički plan i termini'],
    ],
  },
]
