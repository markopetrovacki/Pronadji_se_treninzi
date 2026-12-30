# Pronađi se: backend

FastAPI + PostgreSQL.

## Prvo podešavanje

```bash
python -m venv .venv
.venv\Scripts\activate            # Mac i Linux: source .venv/bin/activate
pip install -r requirements.txt
```

1. Kopiraj `.env.example` u `.env` i popuni ga.
2. U PostgreSQL-u napravi praznu bazu sa imenom iz `DATABASE_URL`.
3. Napravi tabele i upiši početne podatke:

```bash
alembic upgrade head
python -m app.seed                # gradovi i specijalnosti
python -m app.seed_exercises      # vežbe i šabloni
python -m app.seed_content        # kategorije bloga i sprave
python -m app.seed_plans          # gotovi planovi (posle seed_exercises)
```

## Svaki dan

```bash
uvicorn app.main:app --reload     # http://localhost:8000/docs
```

Dok je `SMTP_HOST` prazan, emailovi se ne šalju, nego se ispisuju u ovom terminalu. Odatle kopiraj
link za potvrdu emaila ili novu lozinku. Da bi stvarno stizali, popuni `SMTP_` podešavanja (uputstvo
za Gmail je u `.env.example`), ponovo pokreni backend i probaj `python -m app.send_test_email tvoj@email.com`.

## Ostale komande

| Komanda | Šta radi |
|---|---|
| `alembic revision --autogenerate -m "opis"` | pravi migraciju posle izmene u `models.py` |
| `alembic upgrade head` | primenjuje migracije |
| `python -m app.make_admin tvoj@email.com` | daje nalogu pristup admin delu |
| `python -m app.send_test_email tvoj@email.com` | proverava da li slanje emailova radi |
| `python -m app.setup_storage` | pravi mesto za slike na Supabase-u i proverava ga (vidi `OBJAVLJIVANJE.md`) |
| `python -m app.send_reminders` | podsetnici za merenje, na pravom sajtu jednom dnevno |

### Slike

Dok je `SUPABASE_URL` prazan, slike profila i parkova čuvaju se u folderu `uploads` na tvom računaru.
Pravila za slike su u `app/services/images.py`.

### Admin deo

Daj svom nalogu pristup (`python -m app.make_admin tvoj@email.com`), pa osveži sajt i otvori
http://localhost:3000/admin. Spisak stranica je u `pronadji-se-web/README.md`.

Gotovi planovi se ne vide na sajtu dok ih ne objaviš: daj svom nalogu admin pristup, prijavi se na
http://localhost:8000/docs (`POST /auth/login`), pa za svaki plan pokreni
`PATCH /admin/suggested-plans/{plan_id}` sa `{"is_published": true}`.

### Objave i parkovi

Rute koje koristi admin deo sajta:

| Ruta | Šta radi |
|---|---|
| `POST /editor/posts` | nova objava; `"status": "published"` je objavljuje, a `published_at` u budućnosti zakazuje |
| `PATCH /editor/posts/{post_id}` | izmena objave |
| `PATCH /admin/posts/{post_id}/featured` | istaknuta objava, veliki blok na blogu |
| `PATCH /admin/users/{user_id}/writing-right` | daje osobi pravo da piše objave |
| `GET /admin/parks` | predlozi parkova koji čekaju |
| `POST /admin/parks/{park_id}/decision` | `{"approve": true}` objavljuje park |
| `GET /admin/summary` | koliko čega čeka administratora |

Kako se piše tekst objave opisano je u `pronadji-se-web/README.md`.

### Izmišljeni podaci za probu

Samo na tvom računaru; na pravom sajtu skripta odbija da radi.

| Komanda | Šta radi |
|---|---|
| `python -m app.seed_demo` | dodaje 10 trenera |
| `python -m app.seed_demo prihvati` | treneri prihvataju zahteve koji čekaju |
| `python -m app.seed_demo odbij` | treneri odbijaju zahteve koji čekaju |
| `python -m app.seed_demo utisci` | objavljuje utiske o njima |
| `python -m app.seed_demo klijenti tvoj@email.com` | tvom trenerskom nalogu dodaje 5 klijenata i 3 zahteva |
| `python -m app.seed_demo objave` | dodaje 25 primera objava |
| `python -m app.seed_demo parkovi` | dodaje 8 primera parkova |
| `python -m app.seed_demo obrisi` | briše sve izmišljene naloge, objave i parkove, i sve što je vezano za njih |


Test nalozi sa lozinkom (lični profil, trener sa 7 klijenata, administrator, autor):
`python -m app.seed_test`. Svi nalozi su opisani na vrhu fajla `app/seed_test.py`.

## Gde je šta

- `app/routers`: adrese (rute), po jedna oblast u fajlu
- `app/schemas`: oblik podataka koje rute primaju i vraćaju
- `app/services`: pravila, na primer šta trener sme da vidi (`sharing.py`)
- `app/models.py`: tabele u bazi
- `app/dependencies.py`: ko je prijavljen, da li je trener, administrator ili autor
- `alembic/versions`: istorija izmena baze; već primenjene fajlove ne menjaj
