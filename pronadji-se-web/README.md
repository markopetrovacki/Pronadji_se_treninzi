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
- `src/adminApi.js`: pozivi za admin deo: objave, odobravanje, parkovi, pitanja korisnika
- `src/messagesApi.js`: pozivi za poruke, obaveštenja i podešavanja emailova
- `src/unread.jsx`: broj nepročitanih poruka i obaveštenja (`useUnread()`)
- `src/appointments.js`: nazivi i pravila za termine
- `src/trainers.js`: nazivi i pravila za trenere i saradnju
- `src/training.js`: nazivi, boje i pravila za treninge i serije
- `src/search.js`: predlozi u pretrazi i pretraga stranica i vežbi
- `src/posts.js`: nazivi i boje kategorija bloga
- `src/dates.js`: računanje sa danima, nedeljama i mesecima
- `src/useLoad.js`: učitavanje podataka (`data`, `error`, `reload`)
- `src/body.js`: nazivi ciljeva i pravila koja promena je „dobra“ za koji cilj
- `src/format.js`: prikaz datuma i brojeva
- `src/auth.jsx`: ko je prijavljen (`useAuth()`)
- `src/navigation.js`: linkovi u meniju i footeru
- `src/index.css`: boje i dugmad

Google znak za dugme je `public/ikone/google.svg`. Pravila za njega su na
https://developers.google.com/identity/branding-guidelines.

Sajt prikazuje `.webp` slike, jer su mnogo manje. PNG fajlovi ostaju zbog objava koje ih već koriste.
`npm run slike` preuzima samo PNG, pa novu sliku iz dizajna prvo sačuvaj i kao `.webp`.
Slika koja se vidi kada se link podeli je `public/slike/deljenje.jpg`, a tekst uz nju je u `index.html`.

## Moj plan

| Adresa | Stranica | Folder |
|---|---|---|
| `/moj-plan` | uputstvo: kako sajt funkcioniše, za goste i korisnike | `src/pages/PlanGuide` |
| `/moj-plan/kalendar` | pregled, kalendar, moji treninzi, evidencija, ciljevi, istorija i statistika, jedno ispod drugog | `src/pages/Plan` |
| `/trener/treninzi` | treninzi trenera, koje šalje klijentima | `src/pages/TrainerPanel/PanelTrainings.jsx` |
| `/trener/klijenti/:id/pregled` | klijentova stranica kako je vidi trener, prema dozvolama | `src/pages/TrainerPanel/ClientView.jsx` |
| `/moj-plan/kalendar?sablon=12#treninzi` | moji treninzi: šabloni, vežbe i zakazivanje (`sablon=novi` za nov) | `src/pages/Training` |
| `/moj-plan/trening/:id` | upis urađenog na telefonu; na računaru vodi na evidenciju u `/moj-plan/kalendar` | `src/pages/Workout` |

Delovi stranice `/moj-plan/kalendar` imaju svoje adrese: `#pregled`, `#kalendar`, `#treninzi`, `#evidencija`, `#ciljevi`,
`#istorija` i `#statistika`. Kalendar i evidencija dele izabrani dan iz adrese (`?dan=2026-12-28`), a `&trening=`
kaže koji trening je otvoren kada ih u danu ima više. Vrste ciljeva su u `src/pages/Plan/goalTypes.js`.

**Gotovi planovi** se trenutno nigde ne prikazuju. Stranica je sačuvana u `src/pages/Plan/SuggestedPlans.jsx`, gde
piše i kako se vraća.

**Video uputstva** su u `src/pages/PlanGuide/videos.js`. Svaki video je jedna stavka u listi: upiši YouTube
link u `video` i trajanje u `duration`. Za novi video dodaj još jednu stavku, a strelice i tačkice se
pojavljuju same. Dok je `video` prazan, piše „Video uskoro stiže“.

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

U ovim adresama `:id` klijenta je broj saradnje, a ne korisnika. Klijent termine potvrđuje na `/moj-plan/kalendar`.

## Poruke i podešavanja

| Adresa | Stranica | Folder |
|---|---|---|
| `/poruke/:id` | razgovori sa trenerom | `src/pages/Messages` |
| `/obavestenja` | obaveštenja korisnika | `src/pages/Messages` |
| `/podesavanja` | nalog, lozinka, deljenje, saglasnost, emailovi, preuzimanje podataka, brisanje naloga | `src/pages/Settings` |

Iste stranice za poruke i obaveštenja koristi i trener, na svojim adresama. Otvoren razgovor proverava
nove poruke svakih 5 sekundi, a brojevi u meniju se osvežavaju jednom u minutu.

Pitanja za tim sajta korisnik šalje na `/podrska` (`src/pages/Support`), a odgovara administrator.

## Admin deo

Sve je u `src/pages/Admin` i učitava se tek kada se otvori `/admin`. Pristup daje komanda
`python -m app.make_admin tvoj@email.com` na backendu. Autor koji nije administrator vidi samo svoje objave.

| Adresa | Stranica |
|---|---|
| `/admin` | koliko čega čeka |
| `/admin/objave` | lista objava, isticanje i brisanje |
| `/admin/objave/nova`, `/admin/objave/:id` | pisanje, pregled, zakazivanje i objavljivanje |
| `/admin/autori` | ko još sme da piše objave |
| `/admin/utisci`, `/admin/diplome` | odobravanje utisaka i diploma |
| `/admin/parkovi` | odobravanje, izmena i dodavanje parkova |
| `/admin/pitanja/:id` | pitanja korisnika i odgovori tima |
| `/admin/predlozi` | poruke iz forme „Podeli svoje mišljenje“ |

Slike za objave (glavna i u tekstu) dodaju se dugmetom „Dodaj sliku“ i čuvaju se u folderu `objave` u
Supabase Storage-u. Glavna može da bude i slika iz `public/slike/objave`. Kada tamo dodaš novu `.webp` sliku, upiši njeno ime i u listu `SITE_IMAGES` u `src/pages/Admin/postForm.js`.

## Slike i zatvaranje naloga

`src/components/ImageButton.jsx` otvara izbor slike, `src/images.js` je smanjuje pre slanja, a
`src/components/ProfilePhoto.jsx` je slika na profilu. Administrator zatvara nalog koji krši pravila na
`/admin/korisnici` (`src/pages/Admin/Users.jsx`).

## O nama i pravne stranice

`/o-nama` je u `src/pages/About`, a `/politika-privatnosti` i `/uslovi-koriscenja` u `src/pages/Legal`.
Ime i adresa onoga ko vodi sajt i datum poslednje izmene upisuju se na dnu fajla `src/pages/Legal/LegalPage.jsx`.

## Blog i sportovi

Dok je `BLOG_READY` u `src/navigation.js` na `false`, posetioci na blogu vide „Uskoro“, a administratori i
autori pravi blog. Kad objave budu spremne, upiši `true`.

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
| `![Opis](adresa)` | slika sa opisom ispod; upisuje je dugme „Dodaj sliku“ |
| `[tekst](/treneri)` | link; adrese van sajta otvaraju novi tab |

Teme su tagovi objave. Dugmad na stranicama sportova (Tehnika, Ishrana, Trke...) prikazuju objave sa
tagom koji je isto napisan; spisak je u `src/posts.js`.
