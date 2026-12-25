// Preuzima slike i ikone iz Figma dizajna u folder public.
// Pokreni kad god se ovde doda nova slika: npm run slike
// Linkovi važe 7 dana (do 31.12.2026), a preuzeti fajlovi ostaju u projektu.
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const BASE = 'https://www.figma.com/api/mcp/asset/'
const DESKTOP = 'b1f02c92-406a-4700-90b3-74283fbc9572/'
const PHONE = '10684e58-415f-4cd4-8308-f4205c151834/'
const MENU = '026c8f75-14d4-49e9-ab92-704dd5544eb2/'
const FORM = 'dee02e23-5bce-468a-a712-df1e19be1f4f/'

const AUTH = '235f239b-6b0f-407f-8575-9fbf51c216d4/'
const CONFIRM = '3a751607-bda3-468a-a027-63a2fa1abbb1/'
const PASSWORD = '146e7492-0024-4f43-8c97-4591e85ad44a/'

const FILES = {
  'slike/moj-plan.png': DESKTOP + '22884b011beef411.png',
  'slike/teretana.png': DESKTOP + 'b985e0c2b3541e4a.png',
  'slike/street-workout.png': DESKTOP + '10367bea4757a58f.png',
  'slike/trcanje.png': DESKTOP + '4dc08e56f91b152c.png',
  'slike/zagrevanje.png': DESKTOP + '3178d92c46eca829.png',
  'slike/street-benefiti.png': DESKTOP + '587712af3305cb7b.png',
  'slike/maraton.png': DESKTOP + 'd12d8455f57f7efd.png',
  'slike/maraton-trkaci.png': DESKTOP + 'ac2d53ac050da0c3.png',
  'ikone/strelica-tamna.svg': DESKTOP + '795f397080f799d3.svg',
  'ikone/strelica-svetla.svg': DESKTOP + 'eea6f30940e0df40.svg',
  'ikone/katanac.svg': DESKTOP + 'cbe74c0384f6cfda.svg',
  'ikone/plus.svg': DESKTOP + '6be65ca90c899b09.svg',
  'ikone/zatvori.svg': DESKTOP + '362f3573a8a11673.svg',
  'ikone/korisnik.svg': DESKTOP + 'a47331cb5a128ca0.svg',
  'ikone/lupa.svg': DESKTOP + '5b8af863e7f81ebc.svg',
  'ikone/tacke.svg': DESKTOP + 'a19c69482b8c82fb.svg',
  'ikone/lupa-telefon.svg': PHONE + 'cf69ddc97caa35fe.svg',
  'ikone/meni.svg': PHONE + 'cdd4149bc9f054dc.svg',
  'ikone/desno.svg': PHONE + '30075882d82cbab0.svg',
  'ikone/plus-telefon.svg': PHONE + 'c12cb84d8f9f0f7e.svg',
  'ikone/zatvori-meni.svg': MENU + '024469c335d1a5af.svg',
  'ikone/strelica-gore.svg': MENU + 'eb9985ebdda1eb45.svg',
  'ikone/uspeh.svg': FORM + '85d14ba1c937c8d4.svg',
  'ikone/kvacica.svg': AUTH + '96b3926476ab5616.svg',
  'ikone/strelica-ljubicasta.svg': AUTH + '362c7d31d97cb525.svg',
  'ikone/koverta.svg': CONFIRM + '7fa1dde657b1d265.svg',
  'ikone/katanac-ljubicasti.svg': PASSWORD + '6774c6b3d725ebf3.svg',
}

let failed = 0
for (const [file, asset] of Object.entries(FILES)) {
  try {
    const response = await fetch(BASE + asset)
    if (!response.ok) throw new Error(`status ${response.status}`)
    const target = path.join('public', file)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, Buffer.from(await response.arrayBuffer()))
    console.log('✓', file)
  } catch (error) {
    failed += 1
    console.error('✗', file, error.message)
  }
}
console.log(failed ? `\nNije preuzeto: ${failed}` : '\nSve slike su preuzete.')
process.exitCode = failed ? 1 : 0
