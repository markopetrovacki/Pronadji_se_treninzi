# Pronađi se: frontend

React + Vite. Potreban je Node.js 22.12 ili noviji (LTS).

```bash
npm install
npm run slike   # samo prvi put: preuzima slike i ikone iz Figma dizajna
npm run dev     # http://localhost:3000
```

Backend mora da radi na http://localhost:8000.

- `src/pages`: stranice
- `src/components`: delovi koji se ponavljaju (header, footer, forma)
- `src/api.js`: pozivi backenda
- `src/auth.jsx`: ko je prijavljen (`useAuth()`)
- `src/navigation.js`: linkovi u meniju i footeru
- `src/index.css`: boje i dugmad
