# Objavljivanje sajta: Supabase + Vercel

Sajt i backend su u jednom Vercel projektu i na istoj adresi. Backend je ispod `/api`.
Baza i slike su na Supabase-u. Podešavanja za Vercel su u `vercel.json`.

Lozinke i ključeve upisuj samo u Vercel i u terminal. Ne idu na GitHub.

## 1. Pre objavljivanja, na svom računaru

U folderu `pronadji-se-api`, sa uključenim virtuelnim okruženjem:

```
pip install -r requirements.txt
alembic upgrade head
```

Pokreni sajt, probaj ga, pa pošalji sve izmene na GitHub.

## 2. Šta ti treba sa Supabase-a

| Šta | Gde je |
|---|---|
| Adresa baze za Vercel, port **6543** | dugme Connect > Transaction pooler |
| Adresa baze za tvoj terminal, port **5432** | dugme Connect > Session pooler |
| Adresa projekta, `https://nesto.supabase.co` | dugme Connect ili Settings > API Keys |
| Tajni ključ, počinje sa `sb_secret_` | Settings > API Keys > Secret keys |

U adresama baze zameni `[YOUR-PASSWORD]` lozinkom baze, zajedno sa uglastim zagradama. Ako lozinka
ima znakove kao što su `@ # % /`, napravi novu samo od slova i brojeva (Database > Settings).

## 3. Tabele, početni podaci i mesto za slike

Otvori **nov** terminal u folderu `pronadji-se-api`. `set` važi samo dok je taj terminal otvoren, pa se
tvoj `.env` ne menja.

```
.venv\Scripts\activate
set "DATABASE_URL=adresa baze sa portom 5432"
set "SUPABASE_URL=https://nesto.supabase.co"
set "SUPABASE_SECRET_KEY=sb_secret_..."

alembic upgrade head
python -m app.seed
python -m app.seed_exercises
python -m app.seed_content
python -m app.setup_storage
```

Ostavi ovaj terminal otvoren, treba ti u koraku 6.

## 4. Vercel

1. Add New > Project > izaberi repozitorijum `Pronadji_se_treninzi`.
2. Ime projekta postaje adresa: `pronadji-se` daje `pronadji-se.vercel.app` ako je slobodno.
3. Root Directory ostavi kako jeste (glavni folder), a komande za build ne menjaj.
4. U Environment Variables upiši, samo za Production:

| Naziv | Vrednost |
|---|---|
| `DATABASE_URL` | adresa baze sa portom **6543** |
| `SECRET_KEY` | nov ključ: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `GOOGLE_CLIENT_ID` | isto kao u tvom `.env` |
| `GOOGLE_CLIENT_SECRET` | isto kao u tvom `.env` |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `pronadji.se.treninzi@gmail.com` |
| `SMTP_PASSWORD` | lozinka za aplikacije, isto kao u tvom `.env` |
| `EMAIL_FROM` | `Pronađi se <pronadji.se.treninzi@gmail.com>` |
| `ADMIN_EMAIL` | `pronadji.se.treninzi@gmail.com` |
| `CRON_SECRET` | nov ključ, napravljen istom komandom kao `SECRET_KEY`; za dnevne podsetnike |
| `SUPABASE_URL` | `https://nesto.supabase.co` |
| `SUPABASE_SECRET_KEY` | `sb_secret_...` |

`FRONTEND_URL`, `GOOGLE_REDIRECT_URI` i `COOKIE_SECURE` **ne upisuj**, na Vercel-u se podešavaju sami.

5. Deploy. Zatim otvori `https://TVOJA-ADRESA/api/health`. Treba da piše `{"status":"ok"}`.

Ako ne piše, otvori projekat na Vercel-u > Logs. Najčešće nedostaje neka vrednost iz tabele.
Posle svake izmene vrednosti potreban je nov deploy: Deployments > ... > Redeploy.

## 5. Google prijava

Google Cloud konzola > Google Auth Platform:

1. Clients > tvoj klijent > Authorized redirect URIs > dodaj (staru za localhost ostavi):
   `https://TVOJA-ADRESA/api/auth/google/callback`
2. Branding: početna strana `https://TVOJA-ADRESA`, politika privatnosti
   `https://TVOJA-ADRESA/politika-privatnosti`, uslovi `https://TVOJA-ADRESA/uslovi-koriscenja`.
3. Audience > Publish app. Dok je u režimu Testing, prijavljuju se samo test korisnici.

## 6. Tvoj admin nalog

Registruj se na novom sajtu, pa u terminalu iz koraka 3:

```
python -m app.make_admin tvoj@email.com
```

Zatvori taj terminal, da slučajno ne menjaš pravu bazu.

## 7. Provera pre nego što podeliš link

- registracija, potvrda emaila, nova lozinka, prijava preko Google-a
- slika na profilu, predlog parka sa slikom, odobravanje u admin delu
- plan treninga i kalendar na telefonu
- osvežavanje stranice na `/treneri`
- `OWNER` u `pronadji-se-web/src/pages/Legal/LegalPage.jsx`

## Kasnije izmene

Svako slanje na `main` samo objavljuje novu verziju. Ako izmena menja bazu (nov fajl u
`alembic/versions`), prvo ponovi korak 3 samo sa `alembic upgrade head`, pa tek onda pošalji kod.

Besplatan Supabase nema automatske kopije baze i pauzira se posle nedelju dana bez aktivnosti.

Sopstveni domen: Vercel > Settings > Domains, pa novu adresu dodaj i u Google konzolu (korak 5).
