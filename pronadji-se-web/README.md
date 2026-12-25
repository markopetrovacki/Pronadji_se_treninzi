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
- `src/body.js`: nazivi ciljeva i pravila koja promena je „dobra“ za koji cilj
- `src/format.js`: prikaz datuma i brojeva
- `src/auth.jsx`: ko je prijavljen (`useAuth()`)
- `src/navigation.js`: linkovi u meniju i footeru
- `src/index.css`: boje i dugmad

Zvanični Google znak za dugme preuzmi sa https://developers.google.com/identity/branding-guidelines
("Download Pre-Approved Brand Icons") i sačuvaj SVG sa samim znakom kao `public/ikone/google.svg`.
Dok ga nema, dugme radi i prikazuje samo tekst.
