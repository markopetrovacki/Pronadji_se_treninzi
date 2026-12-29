// Preuzima slike i ikone iz Figma dizajna u folder public.
// Pokreni kad god se ovde doda nova slika: npm run slike
// Linkovi važe 7 dana (do 1.1.2027), a preuzeti fajlovi ostaju u projektu.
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
const HEAD = '0b12e954-86f5-4710-b079-266cb709e16c/'
const BODY = 'eae6969e-48b0-4fcc-a492-d7904a7c304d/'
const EMPTY = 'e1d525b9-1df8-40d7-b5dc-77e92c4fa3d2/'
const CLOSE = 'af0669fa-199b-4b42-9dd6-a21f04c68dd1/'
const CHECK = '0505fe63-82e4-4dea-92ac-a4d8c9e4463f/'
const CALENDAR = '9d8cccd5-0cb5-4640-a84d-1979fdbe2bfb/'
const OVERVIEW = 'c595bf7b-a5a6-47bf-9322-130dbf041675/'
const WEEK = 'c53883c0-3dba-45a3-b7e5-e309272acb55/'
const LOG = '2cbe7cf0-8d5b-44ae-8646-3b6fa1923e5c/'
const LOG_WIDE = 'c11f48cd-2395-4fa9-922f-4b77fa37fdd5/'
const FINISH = 'b1931e21-235b-4f1c-9d94-d8d0f4b7d94d/'
const NEW_PLAN = '5514dace-ea9c-4edc-a4de-8febea71bb34/'
const TRAINER = '7c453334-e3bb-4b7b-a4d1-b9de057072a7/'
const STARS = '1fba0f55-79a3-4d0a-8951-fb12e917587b/'
const SENT = '38a173e1-6bb8-4dfd-81a4-bdd36c7ab2a8/'

const PANEL = '66de09f2-098d-4893-b80f-c8f47d0be887/'
const NUMBERS = '0bdba6b0-4419-407b-8554-ce75b8a21dee/'
const APPOINTMENT = '6eb899cc-d87c-4873-aa3c-bd0fbe7aee42/'
const NOTES = '99222827-1fcc-42d0-aefe-3eed78524dec/'
const ANSWER = 'e41a6ca8-0545-4fe0-8b11-ac339bab486a/'

const CHAT = 'e71cfc9e-758b-486f-8e96-1d69b3f36e12/'
const NO_MESSAGES = '447ba2b0-5495-499a-b6c2-060fcf6db23a/'

const GYM = '653f3a33-fc5a-475a-89b4-06e7e625b2bf/'
const HOME = '3b0cdedf-bcb5-422d-bb61-cbea960ec27d/'
const STREET = '05c63ea4-16c7-4d44-a7cd-2b72159c6a38/'
const RUNNING = '15688ebc-1c99-42f8-8cf2-5584d4e616a4/'
const POST = '8f769762-6e06-451a-a570-47e574164f2a/'
const PARKS = 'de913946-41a6-47d5-82d3-2b8e9d1471f6/'
const GOOD_PARK = '2db8ff70-23c5-4099-aa3d-8f82e0f621fa/'
const RUNNING_END = 'e127f7a0-916b-4d10-aaff-eef00d54de14/'

const WEEK_PLAN = '2117091a-038c-4cb1-8fa8-d9e666983377/'
const STATS = '634e4f4d-0175-45ad-9b4a-45da4638f8b8/'
const GUIDE = '6aeb938f-ad52-482a-adec-eb7bfd03ee02/'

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
  'ikone/olovka.svg': HEAD + 'aa14c05c9f34cf8e.svg',
  'ikone/grafikon.svg': HEAD + '4a06fc60674f8c5b.svg',
  'ikone/strelica-desno.svg': HEAD + '0b2bd9e6981bf9da.svg',
  'ikone/lenjir.svg': BODY + '8d4b60df19719c29.svg',
  'ikone/vaga.svg': BODY + 'acba0a9afda1012b.svg',
  'ikone/srce.svg': BODY + 'a908f4995284b8d6.svg',
  'ikone/kap.svg': BODY + 'afe8439883ee0182.svg',
  'ikone/torta.svg': BODY + 'b1b71ddee9d04c40.svg',
  'ikone/istorija.svg': BODY + '7b1b090224c3925a.svg',
  'ikone/plus-beli.svg': BODY + 'c9c84486f356278f.svg',
  'ikone/meta.svg': BODY + '5ed370beb00270ab.svg',
  'ikone/info.svg': BODY + 'e7c6425311d3f06e.svg',
  'ikone/vaga-velika.svg': EMPTY + 'a787d09210256869.svg',
  'ikone/zatvori-prozor.svg': CLOSE + '0194d5142f0136db.svg',
  'ikone/kvacica-zelena.svg': CHECK + '23d732151fbc2d83.svg',
  'ikone/prevuci.svg': CALENDAR + 'efb828613c5f4d2a.svg',
  'ikone/kalendar-zeleni.svg': OVERVIEW + '9cef295843bf033c.svg',
  'ikone/stubici.svg': OVERVIEW + '6963131e90d680cd.svg',
  'ikone/sat.svg': OVERVIEW + 'f1b2bc74108e6861.svg',
  'ikone/plamen.svg': OVERVIEW + '87a9450d382206d8.svg',
  'ikone/levo.svg': WEEK + 'e30649ba5dece6ae.svg',
  'ikone/desno-ljubicasta.svg': WEEK + '307af7a18be9c4c2.svg',
  'ikone/desno-mala.svg': WEEK + '73b962e0faf122e2.svg',
  'ikone/znak-zavrsen.svg': WEEK + '19a37aff1280dd44.svg',
  'ikone/znak-zavrsen-beli.svg': WEEK + '24a8b32763779f42.svg',
  'ikone/znak-propusten.svg': WEEK + 'd1eb5b0d186fad77.svg',
  'ikone/nazad-bela.svg': LOG + '76eaf7c7c01e707e.svg',
  'ikone/vezba-gotova.svg': LOG + '99e98e3ea9af0fb9.svg',
  'ikone/serija-gotova.svg': LOG_WIDE + 'b45c774f67b0debe.svg',
  'ikone/kvacica-velika.svg': FINISH + '85f2554fc4e781be.svg',
  'ikone/kalendar.svg': NEW_PLAN + 'b4e012fd8811ee10.svg',
  'ikone/provereno.svg': TRAINER + '1380c6b43736df2d.svg',
  'ikone/zvezda.svg': STARS + 'cd0b203d841fffff.svg',
  'ikone/zvezda-pola.svg': STARS + 'd04eeb44b39c3e0e.svg',
  'ikone/korisnik-beli.svg': PANEL + '4e5afd1c5a015e4e.svg',
  'ikone/strelica-desno-bela.svg': PANEL + '4cd464df9af7f069.svg',
  'ikone/klijenti.svg': NUMBERS + '4e9d18a4e2489ee5.svg',
  'ikone/tegic.svg': NUMBERS + '285222b67d4f715c.svg',
  'ikone/kalendar-plavi.svg': NUMBERS + '9632b0f49669d9f6.svg',
  'ikone/novi-klijent.svg': NUMBERS + '7e40ccbdee5f68c3.svg',
  'ikone/termin-dan.svg': APPOINTMENT + '1cb639f8fc041dd9.svg',
  'ikone/termin-sat.svg': APPOINTMENT + 'ae33c7b09c473b7f.svg',
  'ikone/termin-mesto.svg': APPOINTMENT + 'f8c3f74ca365438b.svg',
  'ikone/termin-fokus.svg': APPOINTMENT + '4845797354705254.svg',
  'ikone/katanac-zlatni.svg': NOTES + '414587a593520082.svg',
  'ikone/vidljivo.svg': ANSWER + '9e437d5fda5ecb29.svg',
  'ikone/skriveno.svg': ANSWER + '605222cc23b6256f.svg',
  'ikone/prihvati.svg': ANSWER + '83dead7508746cd9.svg',
  'ikone/odbij.svg': ANSWER + '5e1003da2e69d3e4.svg',
  'ikone/posalji.svg': CHAT + 'f042f74300c04de1.svg',
  'ikone/poruka.svg': NO_MESSAGES + '1dbf6be570273f71.svg',
  'slike/objave/bonton.png': GYM + '795797d752f1859d.png',
  'slike/objave/ledja.png': GYM + 'b1c59f6f19cd7168.png',
  'slike/objave/mrtvo-dizanje.png': GYM + 'b400e0b019efc8be.png',
  'slike/objave/cucanj.png': GYM + 'df034b4a8b9c8bc4.png',
  'slike/objave/ishrana.png': GYM + 'd8879628e795708d.png',
  'slike/objave/san.png': GYM + '28487107d08a12cb.png',
  'slike/objave/istezanje.png': GYM + '88ff9561f65adceb.png',
  'slike/objave/kutak.png': HOME + 'bf72d110c82e314a.png',
  'slike/objave/sklek.png': HOME + '2de84b204e7b19f0.png',
  'slike/objave/trbusnjaci.png': HOME + 'ecce17dab5d7d33e.png',
  'slike/objave/mobilnost.png': HOME + '8da43510ba597d2e.png',
  'slike/objave/istezanje-kuca.png': HOME + '9de213df47fdadf9.png',
  'slike/objave/tegovi-kuca.png': HOME + '16df1723a2b1d928.png',
  'slike/objave/plank.png': HOME + '5c03c67a81cd24a2.png',
  'slike/objave/muscle-up.png': STREET + '198ac33d1a169d68.png',
  'slike/objave/patike.png': RUNNING + 'e23154a8d74010be.png',
  'slike/objave/trcanje-zima.png': RUNNING + 'fbd5aaeea1076500.png',
  'slike/objave/polumaraton.png': RUNNING + '238191e2053b96f4.png',
  'slike/objave/trcanje-par.png': RUNNING + '3d04dda7e0f7dcca.png',
  'slike/parkovi/usce.png': PARKS + 'e6eb36cd0827e5bf.png',
  'slike/parkovi/ada.png': PARKS + 'ab4e8b23f1ebd5d1.png',
  'slike/parkovi/limanski.png': PARKS + 'ef12d10b1fea3c95.png',
  'slike/parkovi/veliki-park.png': PARKS + '5af3126dd9177fc6.png',
  'ikone/tegic-beli.svg': GYM + '2db409c22e94b52f.svg',
  'ikone/kuca.svg': GYM + '79b85c1e587ddc42.svg',
  'ikone/tegic-sivi.svg': HOME + 'ada70ad793bc3565.svg',
  'ikone/kuca-bela.svg': HOME + '07291b4b034d5134.svg',
  'ikone/knjiga.svg': GYM + '935bd13ab077d943.svg',
  'ikone/strelica-desno-tamna.svg': GYM + 'e5e62e57b0a1b65b.svg',
  'ikone/strelica-koralna.svg': GYM + 'f03f1c8121096c9b.svg',
  'ikone/lupa-siva.svg': GYM + '6086ea175ebfba50.svg',
  'ikone/kalendar-sivi.svg': GYM + '8811b53e780b9024.svg',
  'ikone/sat-sivi.svg': GYM + 'fba651cf3e032897.svg',
  'ikone/novcanik.svg': STREET + 'c4195cf7d54f5dc2.svg',
  'ikone/telo.svg': STREET + '580a227e183c9ed6.svg',
  'ikone/sunce.svg': STREET + 'c9b25142230fb284.svg',
  'ikone/rast.svg': STREET + '970b6253b2b90be9.svg',
  'ikone/vezba-zgib.svg': STREET + '3316b2da189874e9.svg',
  'ikone/vezba-australijski-zgib.svg': STREET + '471721ebda9edc62.svg',
  'ikone/vezba-propadanje.svg': STREET + '8bf70eeacb869ec9.svg',
  'ikone/vezba-sklek.svg': STREET + '61d750047f819e30.svg',
  'ikone/vezba-cucanj.svg': STREET + '33e9ef363f42e7eb.svg',
  'ikone/vezba-l-sit.svg': STREET + '17677277bdeeeda6.svg',
  'ikone/mesto.svg': PARKS + '1ce3ac63a9243458.svg',
  'ikone/park-vratilo.svg': GOOD_PARK + '5abc5642e1af3032.svg',
  'ikone/park-razboj.svg': GOOD_PARK + '7294039d18d86876.svg',
  'ikone/park-niska-precka.svg': GOOD_PARK + '2ceeccb505f356f7.svg',
  'ikone/park-lestve.svg': GOOD_PARK + '90f9ee5517db154c.svg',
  'ikone/park-podloga.svg': GOOD_PARK + 'cc7ab62c67d9b35f.svg',
  'ikone/park-rasveta.svg': GOOD_PARK + '98c2e7b0f43492e8.svg',
  'ikone/park-cesma.svg': GOOD_PARK + 'afe8439883ee0182.svg',
  'ikone/park-tabla.svg': GOOD_PARK + '47a86d6388567c92.svg',
  'ikone/staza-naslov.svg': RUNNING + '3bd0a6068531356d.svg',
  'ikone/staza-put.svg': RUNNING + '15a2c52b634018e8.svg',
  'ikone/staza-kartica.svg': RUNNING + '64caa3730780c87e.svg',
  'ikone/staza-poziv.svg': RUNNING_END + 'd4f3f0ee6c5c3ba0.svg',
  'ikone/korist-srce.svg': RUNNING + '20f64b5bdac8a730.svg',
  'ikone/korist-energija.svg': RUNNING + '45b83fedcbf55638.svg',
  'ikone/korist-osmeh.svg': RUNNING + '650a95da8d423fb8.svg',
  'ikone/korist-san.svg': RUNNING + 'ae916e7f4bba7ed4.svg',
  'ikone/korist-stit.svg': RUNNING + 'd617df6927492b63.svg',
  'ikone/korist-svet.svg': RUNNING + '9739da953f1d590a.svg',
  'ikone/staza-kvacica.svg': RUNNING + '2a357579b61139ff.svg',
  'ikone/zastavica-bela.svg': RUNNING + '1867c7139a94d04e.svg',
  'ikone/zastavica.svg': RUNNING + 'a721f9ddc7039fb4.svg',
  'ikone/savet-patike.svg': RUNNING + 'bc49e5c8ca784320.svg',
  'ikone/savet-zagrevanje.svg': RUNNING + '1b253549691ab73e.svg',
  'ikone/savet-tempo.svg': RUNNING + '4c3b4d13b51e0d7e.svg',
  'ikone/savet-odmor.svg': RUNNING + '7cd99ae6000749b5.svg',
  'ikone/putanja.svg': POST + '6ea44d3d043b8a5e.svg',
  'ikone/nazad-koralna.svg': POST + '8947d21ca4910323.svg',
  'ikone/datum.svg': POST + '5c83cb2ab40a99bc.svg',
  'ikone/citanje.svg': POST + '499bc5aadc4464cc.svg',
  'ikone/sacuvaj.svg': POST + '86cce86af19c7ed6.svg',
  'ikone/podeli.svg': POST + 'c76c83297cae7aea.svg',
  'ikone/sadrzaj.svg': POST + '3e1fbce8769c38a3.svg',
  'ikone/savet.svg': POST + 'b4ca19c838b15263.svg',
  'ikone/mesec.svg': WEEK_PLAN + '5409252543acf2d7.svg',
  'ikone/predstoji.svg': WEEK_PLAN + '3069d8e5a7752469.svg',
  'ikone/odradjeno.svg': STATS + '307e8679b35eaf45.svg',
  'ikone/pehar.svg': STATS + 'e247f6eb6132672b.svg',
  'ikone/pusti.svg': GUIDE + '04efaaf691e9e0a8.svg',
  'ikone/korak-profil.svg': GUIDE + 'eb5647d6e5312e35.svg',
  'ikone/korak-napredak.svg': GUIDE + 'e395af25acf4efef.svg',
  'ikone/poslato.svg': SENT + '9a76effd67785f47.svg',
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
