import { Link } from 'react-router'
import { EMAIL } from '../../navigation.js'
import { MIN_AGE } from '../Profile/personalForm.js'
import LegalPage, { OWNER } from './LegalPage.jsx'

const email = <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
const settings = <Link to="/podesavanja">Podešavanjima</Link>

const SECTIONS = [
  {
    id: 'ko-cuva',
    title: 'Ko čuva tvoje podatke',
    content: <p>Podatke čuva {OWNER || <>osoba koja je napravila i vodi sajt Pronađi se (više na stranici <Link to="/o-nama">O nama</Link>)</>}. Za sva pitanja o privatnosti piši na {email}.</p>,
  },
  {
    id: 'koje-podatke',
    title: 'Koje podatke čuvamo',
    content: (
      <ul>
        <li>Nalog: ime, prezime, email i lozinka u zaštićenom obliku, koji niko ne može da pročita.</li>
        <li>Prijava preko Google naloga: od Google-a dobijamo ime, email i oznaku tvog Google naloga, nikada tvoju lozinku.</li>
        <li>Profil: datum rođenja, i ako ih uneseš, pol, grad, telefon, cilj, iskustvo i slika.</li>
        <li>Telesni podaci: visina, masa, sastav tela, obimi i povrede koje navedeš.</li>
        <li>Treninzi: planovi, odrađeni treninzi, ciljevi i termini sa trenerom.</li>
        <li>Poruke koje razmenjuješ sa trenerom i pitanja koja pošalješ našem timu.</li>
        <li>Treneri: iskustvo, mesto rada, radno vreme, diplome i kontakt koji upišu u trenerski profil.</li>
        <li>Ono što pošalješ sa sajta: utisci o trenerima, predlozi i ocene parkova i poruke iz forme „Podeli svoje mišljenje“.</li>
      </ul>
    ),
  },
  {
    id: 'zasto',
    title: 'Zašto ih čuvamo',
    content: (
      <>
        <p>Nalog, planove, treninge i poruke čuvamo da bi sajt radio i da bismo ti pružili uslugu za koju si napravio/la nalog. Datum rođenja nam je potreban zbog najmanjeg broja godina za nalog.</p>
        <p>Na email šaljemo poruke važne za nalog, na primer potvrdu adrese i novu lozinku, i obaveštenja koja možeš da isključiš u {settings}. Broj pokušaja prijave ograničavamo da bismo zaštitili naloge, a za to pamtimo samo šifrovan otisak adrese sa koje je pokušaj stigao. Iz slika koje dodaš uklanjamo skrivene podatke, na primer mesto snimanja.</p>
      </>
    ),
  },
  {
    id: 'telesni-podaci',
    title: 'Telesni i zdravstveni podaci',
    content: <p>Telesne podatke i podatke o povredama čuvamo samo uz tvoj izričit pristanak. Pristanak povlačiš u {settings} i tada brišemo merenja, visinu, telesne ciljeve i podatke o povredama. Povlačenje ne utiče na ono što je urađeno pre toga.</p>,
  },
  {
    id: 'ko-vidi',
    title: 'Ko još vidi podatke',
    content: (
      <>
        <p>Dok nemaš trenera, svoje treninge i merenja na sajtu vidiš samo ti. Kada pošalješ zahtev, trener vidi ime, poruku, cilj, iskustvo, termine i povrede ako ih navedeš. Kada saradnja počne, vidi i tvoj plan treninga, a telesne podatke i telefon samo ako mu to dozvoliš. Kada se saradnja završi, plan i merenja više ne vidi, a zadržava svoje beleške o saradnji i vaše poruke.</p>
        <p>Sliku sa profila vide treneri kojima pošalješ zahtev ili sa kojima sarađuješ, a sliku trenera i njegovi klijenti. Trenerski profil, zajedno sa slikom, javan je tek kada ga trener objavi. Slika ima nasumičnu adresu i može da je otvori samo onaj ko tu adresu ima. Utisak o treneru je javan kada ga odobrimo.</p>
        <p>Podatke za nas mogu da obrađuju i firme koje pomažu da sajt radi: firma kod koje se nalaze sajt i baza, i Google, preko kog šaljemo emailove i nudimo prijavu. Njihovi serveri mogu da budu van Srbije. Tvoje podatke ne prodajemo.</p>
      </>
    ),
  },
  {
    id: 'koliko-dugo',
    title: 'Koliko dugo ih čuvamo',
    content: <p>Dok imaš nalog. Nalog brišeš u {settings}, i tada odmah brišemo profil, sliku, merenja, planove, treninge i poruke. U rezervnim kopijama, ako postoje, podaci ostaju još kratko, dok te kopije ne isteknu. Park koji si predložio/la ostaje na mapi zajedno sa fotografijom parka, ali bez tvog imena. Duže čuvamo samo ono što zakon traži.</p>,
  },
  {
    id: 'prava',
    title: 'Tvoja prava',
    content: (
      <>
        <p>Možeš da tražiš uvid, ispravku, brisanje, ograničenje obrade i prenos podataka, i da uložiš prigovor. Većinu toga možeš i sam/a: podatke menjaš na profilu, a u {settings} ih preuzimaš i brišeš. Za ostalo piši na {email}. Odgovaramo najkasnije za 30 dana.</p>
        <p>Ako nisi zadovoljan/na odgovorom, možeš da podneseš pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti.</p>
      </>
    ),
  },
  {
    id: 'mladji',
    title: 'Mlađi korisnici',
    content: <p>Nalog možeš da napraviš ako imaš najmanje {MIN_AGE} godina. Ako saznamo da je nalog napravila mlađa osoba, brišemo ga zajedno sa podacima. Ako si roditelj i misliš da se to desilo, piši nam na {email}.</p>,
  },
  {
    id: 'kolacici',
    title: 'Kolačići',
    content: <p>Koristimo samo kolačiće koji su potrebni za prijavu, i nekoliko podešavanja koja ostaju u tvom browseru, na primer dužinu pauze između serija. Nemamo kolačiće za reklame ni za praćenje poseta. Kada pustiš video uputstvo, učitava se sa YouTube-a, koji tada može da koristi svoje kolačiće.</p>,
  },
  {
    id: 'izmene',
    title: 'Izmene',
    content: <p>Ako se nešto važno promeni, obavestićemo te emailom pre nego što izmena počne da važi.</p>,
  },
]

export default function Privacy() {
  return (
    <LegalPage
      title="Politika privatnosti"
      intro="Ukratko: čuvamo samo ono što je potrebno da sajt radi, tvoje podatke ne prodajemo i možeš da ih obrišeš kad god želiš."
      sections={SECTIONS}
    />
  )
}
