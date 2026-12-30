# Pronađi se

Sajt za planiranje treninga, praćenje napretka i saradnju sa personalnim trenerima.

| Folder | Šta je | Tehnologija |
|---|---|---|
| `pronadji-se-api` | backend i baza | Python, FastAPI, PostgreSQL |
| `pronadji-se-web` | sajt | React, Vite |

## Pokretanje

Potrebni su Python 3.12+, Node.js 22.12+ i PostgreSQL. Prvo podešavanje je opisano u README fajlu
svakog foldera. Posle toga otvori dva terminala:

```bash
# 1. backend, http://localhost:8000
cd pronadji-se-api
.venv\Scripts\activate          # Mac i Linux: source .venv/bin/activate
uvicorn app.main:app --reload

# 2. sajt, http://localhost:3000
cd pronadji-se-web
npm run dev
```

Spisak svih adresa backenda je na http://localhost:8000/docs.

Kako se sajt objavljuje na internetu piše u `OBJAVLJIVANJE.md`.

## Kako radimo

- `main` je uvek ispravna verzija. Svaka nova celina ide u svoju granu, na primer `prijava`,
  `moj-profil`, `moj-plan`, i spaja se u `main` kad je proverena.
- Jedan commit = jedna izmena, sa kratkim opisom: „Dodata stranica za prijavu“.
- Lozinke i ključevi stoje samo u `.env`, koji ne ide na GitHub. Novo podešavanje se upisuje i u
  `.env.example`, ali bez prave vrednosti.
