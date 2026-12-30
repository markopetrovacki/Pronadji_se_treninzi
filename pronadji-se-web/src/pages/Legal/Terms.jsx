import { Link } from 'react-router'
import { EMAIL } from '../../navigation.js'
import { MIN_AGE } from '../Profile/personalForm.js'
import LegalPage, { OWNER } from './LegalPage.jsx'

const email = <a href={`mailto:${EMAIL}`}>{EMAIL}</a>

const SECTIONS = [
  {
    id: 'sta-je',
    title: 'Šta je Pronađi se',
    content: <p>Sajt za planiranje treninga, praćenje napretka i povezivanje sa personalnim trenerima. Sajt vodi {OWNER || <>osoba koja ga je napravila (više na stranici <Link to="/o-nama">O nama</Link>)</>}. Kontakt: {email}.</p>,
  },
  {
    id: 'zdravlje',
    title: 'Zdravlje i bezbednost',
    content: <p>Saveti, planovi i brojevi na sajtu nisu medicinski savet i ne zamenjuju lekara. Pre početka treninga posavetuj se sa lekarom, posebno ako imaš povredu, bolest ili si trudna. Ako osetiš bol, vrtoglavicu ili nedostatak vazduha, prestani sa vežbanjem i potraži pomoć.</p>,
  },
  {
    id: 'nalog',
    title: 'Nalog',
    content: <p>Nalog možeš da napraviš ako imaš najmanje {MIN_AGE} godina. Unesi tačne podatke i čuvaj lozinku. Nalog je samo za tebe i ne daje se drugima.</p>,
  },
  {
    id: 'besplatno',
    title: 'Korišćenje je besplatno',
    content: <p>Sajt je trenutno besplatan za korisnike i trenere. Ako uvedemo pretplatu za trenere, obavestićemo ih unapred i ništa ne naplaćujemo bez njihovog pristanka.</p>,
  },
  {
    id: 'treneri',
    title: 'Treneri',
    content: (
      <>
        <p>Svaki korisnik može svoj nalog da pretvori u trenerski. Treneri rade samostalno i nisu zaposleni kod nas. Oznaka „Proverena diploma“ znači samo da smo pregledali podatke o diplomi koje je trener poslao, a ne da garantujemo za njegov rad.</p>
        <p>Cenu, način plaćanja i termine dogovaraš direktno sa trenerom. Sajt ne učestvuje u plaćanju.</p>
      </>
    ),
  },
  {
    id: 'obaveze-trenera',
    title: 'Obaveze trenera',
    content: <p>Trener upisuje tačne podatke o svom iskustvu i diplomama. Podatke klijenata koristi samo za rad sa njima, ne deli ih sa drugima i ne obećava nerealne rezultate.</p>,
  },
  {
    id: 'nije-dozvoljeno',
    title: 'Šta nije dozvoljeno',
    content: <p>Vređanje, uznemiravanje, lažno predstavljanje, reklamiranje bez dozvole, objavljivanje tuđih fotografija ili tekstova bez prava na njih i pokušaji da se dođe do tuđih podataka ili ugrozi rad sajta.</p>,
  },
  {
    id: 'sadrzaj',
    title: 'Sadržaj koji šalješ',
    content: <p>Utisci, predlozi i fotografije parkova ostaju tvoji, a nama dozvoljavaš da ih prikažemo na sajtu. Možeš da tražiš da ih uklonimo.</p>,
  },
  {
    id: 'zatvaranje',
    title: 'Zatvaranje naloga',
    content: <p>Nalog brišeš u <Link to="/podesavanja">Podešavanjima</Link> kad god želiš. Nalog koji krši pravila možemo da zatvorimo, uz objašnjenje na email.</p>,
  },
  {
    id: 'odgovornost',
    title: 'Odgovornost i sporovi',
    content: (
      <>
        <p>Trudimo se da sajt radi bez prekida i da podaci budu tačni, ali to ne možemo da garantujemo. Treniraš na sopstvenu odgovornost, u skladu sa svojim zdravljem i mogućnostima. Ovo ne ograničava odgovornost koja po zakonu ne može da se isključi, ni tvoja prava kao potrošača.</p>
        <p>Primenjuje se pravo Republike Srbije. Ako se pojavi problem, prvo nam piši na {email}, da pokušamo da ga rešimo dogovorom. Ako ne uspemo, nadležan je sud u Republici Srbiji.</p>
      </>
    ),
  },
  {
    id: 'izmene',
    title: 'Izmene pravila',
    content: <p>Ako se nešto važno promeni, obavestićemo te emailom pre nego što izmena počne da važi. Kako čuvamo podatke piše u <Link to="/politika-privatnosti">Politici privatnosti</Link>.</p>,
  },
]

export default function Terms() {
  return (
    <LegalPage
      title="Uslovi korišćenja"
      intro="Ovo su pravila za korišćenje sajta Pronađi se. Kada napraviš nalog, prihvataš ih."
      sections={SECTIONS}
    />
  )
}
