# Pronađi se: frontend

React + Vite. Potreban je Node.js 22.12 ili noviji (LTS).

```bash
npm install
npm run slike   # prvi put i kad stignu nove stranice: preuzima slike i ikone iz Figma dizajna
npm run dev     # http://localhost:3000
```

Backend mora da radi na http://localhost:8000.

- `src/pages`: stranice
- `src/components`: delovi koji se ponavljaju (header, footer, forma)
- `src/api.js`: pozivi backenda
- `src/authApi.js`: pozivi za prijavu, registraciju i lozinku
- `src/profileApi.js`: pozivi za profil, merenja i ciljeve
- `src/planApi.js`: pozivi za plan, treninge, šablone, vežbe i gotove planove
- `src/trainersApi.js`: pozivi za trenere, zahteve i utiske
- `src/trainerApi.js`: pozivi za trenerski panel: klijenti, zahtevi, termini, beleške, profil trenera
- `src/blogApi.js`: pozivi za objave i sačuvane objave
- `src/parksApi.js`: pozivi za parkove, ocene i predloge
- `src/messagesApi.js`: pozivi za poruke, obaveštenja i podešavanja emailova
- `src/unread.jsx`: broj nepročitanih poruka i obaveštenja (`useUnread()`)
- `src/appointments.js`: nazivi i pravila za termine
- `src/trainers.js`: nazivi i pravila za trenere i saradnju
- `src/training.js`: nazivi, boje i pravila za treninge i serije
- `src/posts.js`: nazivi i boje kategorija bloga
- `src/dates.js`: računanje sa danima, nedeljama i mesecima
- `src/useLoad.js`: učitavanje podataka (`data`, `error`, `reload`)
- `src/body.js`: nazivi ciljeva i pravila koja promena je „dobra“ za koji cilj
- `src/format.js`: prikaz datuma i brojeva
- `src/auth.jsx`: ko je prijavljen (`useAuth()`)
- `src/navigation.js`: linkovi u meniju i footeru
- `src/index.css`: boje i dugmad

Zvanični Google znak za dugme preuzmi sa https://developers.google.com/identity/branding-guidelines
("Download Pre-Approved Brand Icons") i sačuvaj SVG sa samim znakom kao `public/ikone/google.svg`.
Dok ga nema, dugme radi i prikazuje samo tekst.

## Moj plan

| Adresa | Stranica | Folder |
|---|---|---|
| `/moj-plan` | pregled i kalendar (nedelja ili mesec) | `src/pages/Plan` |
| `/moj-plan/gotovi` | gotovi planovi | `src/pages/Plan` |
| `/moj-plan/treninzi/:id` | šabloni, vežbe i zakazivanje | `src/pages/Training` |
| `/moj-plan/trening/:id` | upis urađenog i pauza | `src/pages/Workout` |

## Treneri

| Adresa | Stranica | Folder |
|---|---|---|
| `/treneri` | lista sa filterima | `src/pages/Trainers` |
| `/treneri/:id` | javni profil i utisci | `src/pages/Trainers` |
| `/treneri/:id/zahtev` | slanje zahteva | `src/pages/Trainers` |
| `/moji-zahtevi` | zahtevi, deljenje podataka, prekid saradnje, utisak | `src/pages/Requests` |

## Trenerski panel

Sve je u `src/pages/TrainerPanel` i učitava se tek kada trener otvori `/trener`.

| Adresa | Stranica |
|---|---|
| `/trener` | pregled, kalendar termina, statistika, aktivnosti |
| `/trener/klijenti` | lista klijenata i ko traži pažnju |
| `/trener/klijenti/:id` | plan, merenja, cilj, termini i beleške jednog klijenta |
| `/trener/klijenti/:id/trening/:workoutId` | izmena vežbi u klijentovom treningu |
| `/trener/zahtevi/:id` | zahtevi, prihvatanje i odbijanje |
| `/trener/bivsi-klijenti` | završene saradnje i beleške |
| `/trener/profil` | uređivanje i objavljivanje profila, radno vreme, diplome |
| `/trener/poruke/:id`, `/trener/obavestenja` | poruke sa klijentima i obaveštenja |
| `/trener/utisci` | objavljeni utisci |

U ovim adresama `:id` klijenta je broj saradnje, a ne korisnika. Klijent termine potvrđuje na `/moj-plan`.

## Poruke i podešavanja

| Adresa | Stranica | Folder |
|---|---|---|
| `/poruke/:id` | razgovori sa trenerom | `src/pages/Messages` |
| `/obavestenja` | obaveštenja korisnika | `src/pages/Messages` |
| `/podesavanja` | nalog, lozinka, deljenje, saglasnost, emailovi, preuzimanje podataka, brisanje naloga | `src/pages/Settings` |

Iste stranice za poruke i obaveštenja koristi i trener, na svojim adresama. Otvoren razgovor proverava
nove poruke svakih 5 sekundi, a brojevi u meniju se osvežavaju jednom u minutu.

## Blog i sportovi

| Adresa | Stranica | Folder |
|---|---|---|
| `/blog` | sve objave: kategorija, tema, pretraga, redosled | `src/pages/Blog` |
| `/blog/:slug` | jedna objava | `src/pages/Blog` |
| `/sacuvane-objave` | objave koje je korisnik sačuvao | `src/pages/Blog` |
| `/pretraga?q=` | pretraga celog sajta, otvara je polje u headeru | `src/pages/Search` |
| `/sportovi/teretana`, `/sportovi/kod-kuce` | treninzi u teretani i kod kuće | `src/pages/Sports` |
| `/sportovi/street-workout`, `/sportovi/trcanje` | street workout i trčanje | `src/pages/Sports` |
| `/sportovi/street-workout/parkovi` | mapa, tabela, ocene i predlog parka | `src/pages/Parks` |

Tekstovi na stranicama za sportove su u njihovim `.jsx` fajlovima, a objave i parkovi stižu iz baze.

### Kako se piše tekst objave

Tekst je u Markdown formatu. HTML se ne izvršava.

| U tekstu | Na stranici |
|---|---|
| `## Podnaslov` | podnaslov, ulazi i u „Sadržaj“ |
| `1. **Naslov** tekst` | numerisana pravila |
| `> Rečenica` | istaknuta rečenica |
| `> **Savet trenera**`, prazan red `>`, pa `> tekst` | okvir sa savetom |
| `![Opis](https://...)` | slika sa opisom ispod |
| `[tekst](/treneri)` | link; adrese van sajta otvaraju novi tab |

Teme su tagovi objave. Dugmad na stranicama sportova (Tehnika, Ishrana, Trke...) prikazuju objave sa
tagom koji je isto napisan; spisak je u `src/posts.js`.
