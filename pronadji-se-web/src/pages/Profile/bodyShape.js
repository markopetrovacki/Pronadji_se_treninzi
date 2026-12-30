/**
 * Oblik figure prema stvarnim obimima, a za obime koji nisu uneti prema BMI-ju i procentu masti.
 * Ovo je ilustracija, a ne tačan prikaz tela.
 *
 * Crtež je širok 200 i visok 400 (teme je na 4, tabani na 394), a osa tela je x = 0.
 * Telo je simetrično: računa se samo desna polovina, pa se preslika.
 */

// Polovine širine na svakoj visini, pri BMI 22, i koliko se šire za 10 jedinica BMI-ja.
// Za nogu: sredina i polovina širine.
const BODY = {
  male: {
    fat: 18,
    base: { neck: 10.5, shoulder: 47, chest: 35, waist: 28.5, hips: 32, thigh: 15.5, knee: 9.3, calf: 10.6, ankle: 5.4, arm: 9.2, forearm: 7.4 },
    growth: { neck: 1.6, shoulder: 5, chest: 12, waist: 20, hips: 12, thigh: 6, knee: 3.2, calf: 2.8, ankle: 0.8, arm: 4.6, forearm: 2.4 },
  },
  female: {
    fat: 27,
    base: { neck: 8.2, shoulder: 38.5, chest: 29.5, waist: 23, hips: 35, thigh: 16.6, knee: 8.8, calf: 9.8, ankle: 4.8, arm: 7.2, forearm: 5.8 },
    growth: { neck: 1.4, shoulder: 5, chest: 11, waist: 18, hips: 14, thigh: 7, knee: 3.8, calf: 2.8, ankle: 0.8, arm: 4.8, forearm: 2.4 },
  },
}

// Obim u odnosu na visinu, za telo koje je nacrtano sa širinama iz `base`.
// Ko ima ovakve obime, dobija baš te širine; 10 % veći obim znači 10 % širi taj deo tela.
const USUAL = {
  male: { shoulder: 0.64, chest: 0.535, waist: 0.445, hips: 0.53, arm: 0.175, thigh: 0.31, calf: 0.205 },
  female: { shoulder: 0.6, chest: 0.53, waist: 0.425, hips: 0.57, arm: 0.165, thigh: 0.335, calf: 0.213 },
}
const GIRTH_FIELDS = {
  shoulder: ['shoulders_cm'], chest: ['chest_cm'], waist: ['waist_cm'], hips: ['hips_cm'],
  arm: ['left_arm_cm', 'right_arm_cm'], thigh: ['left_thigh_cm', 'right_thigh_cm'], calf: ['calf_cm'],
}
// Delovi koje korisnik ne meri prate najbliži deo koji je izmeren
const FOLLOWS = { forearm: 'arm', knee: 'thigh', ankle: 'calf' }

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/**
 * Obimi za crtanje: { waist: 0.48, ... } u odnosu na visinu, ili null ako nijedan nije unet.
 * valueOf: vraća poslednju vrednost polja u cm, ili null. Leva i desna strana se uprosečavaju.
 */
export function girthsFrom(valueOf, height) {
  const found = Object.entries(GIRTH_FIELDS).flatMap(([part, fields]) => {
    const values = fields.map(valueOf).filter(Boolean)
    return values.length ? [[part, values.reduce((sum, value) => sum + value, 0) / values.length / height]] : []
  })
  return found.length ? Object.fromEntries(found) : null
}

/** Procena iz BMI-ja i masti. Ne crtamo telo ispod zdravog BMI-ja, ma kakav cilj neko upisao. */
function estimate({ figure, bmi = 22, fat = null }) {
  const { base, growth, fat: usual } = BODY[figure] ?? BODY.male
  const size = (clamp(bmi, 18.5, 40) - 22) / 10
  // Isti BMI sa manje masti znači više mišića: uži struk, šira ramena i jače ruke
  const soft = fat === null ? size * 0.3 : clamp((fat - (usual + size * 12)) / 10, -1, 1)
  const w = Object.fromEntries(Object.keys(base).map((part) => [part, base[part] + growth[part] * size]))
  w.waist += 3.4 * soft
  w.hips += 1.2 * soft
  w.shoulder -= 2.6 * soft
  w.chest -= 1.4 * soft
  w.arm -= 0.9 * soft
  // 0 = mišići se ne vide, 1 = vide se jasno
  w.lean = clamp(0.55 - soft * 0.5 - Math.max(size, 0) * 0.45, 0, 1)
  w.belly = clamp(size * 0.75 + Math.max(soft, 0) * 0.35 - 0.2, 0, 1)
  return w
}

/**
 * Širine svih delova tela. Obimi koje je korisnik uneo imaju prednost nad procenom.
 * girths: { sizes, bmi, fat }, obimi i stanje pri kome su izmereni. Za cilj i početak nema izmerenih
 * obima, pa se sadašnji smanjuju ili povećavaju onoliko koliko se menja procena.
 */
export function measure({ figure, bmi, fat, girths }) {
  const w = estimate({ figure, bmi, fat })
  if (!girths) return w
  const kind = BODY[figure] ? figure : 'male'
  const { base } = BODY[kind]
  const then = estimate({ figure, bmi: girths.bmi, fat: girths.fat })
  const sizes = {}
  for (const [part, size] of Object.entries(girths.sizes)) {
    // Granice čuvaju crtež od greške u kucanju (npr. struk 880 cm) i od nezdravo mršavog tela
    sizes[part] = clamp((size / USUAL[kind][part]) * (w[part] / then[part]), 0.75, 1.9)
    w[part] = base[part] * sizes[part]
  }
  for (const [part, source] of Object.entries(FOLLOWS)) {
    if (sizes[source]) w[part] = base[part] * (1 + (sizes[source] - 1) * 0.6)
  }
  if (sizes.waist) w.belly = clamp((sizes.waist - 1) * 2 - 0.2, 0, 1)
  // Ruka mora da stane uz grudi
  w.shoulder = Math.max(w.shoulder, w.chest + 5)
  return w
}

const round = (value) => Math.round(value * 10) / 10

/** Glatka linija kroz tačke (Catmull-Rom pretvoren u Bezijeove krive). */
export function curve(points, closed = false) {
  const at = (index) => closed
    ? points[(index + points.length) % points.length]
    : points[clamp(index, 0, points.length - 1)]
  let path = `M${points[0].map(round)}`
  for (let index = 0; index < points.length - (closed ? 0 : 1); index++) {
    const [before, point, next, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)]
    const first = [point[0] + (next[0] - before[0]) / 6, point[1] + (next[1] - before[1]) / 6]
    const second = [next[0] - (after[0] - point[0]) / 6, next[1] - (after[1] - point[1]) / 6]
    path += `C${first.map(round)} ${second.map(round)} ${next.map(round)}`
  }
  return closed ? `${path}Z` : path
}

export const mirror = (points) => points.map(([x, y]) => [-x, y])

/** Spoljna ivica trupa i noge, od pazuha do stopala, pa unutrašnja ivica do prepona. */
function trunk(w, female) {
  const thighAt = Math.max(w.thigh + 0.8, w.hips - w.thigh + 0.5)
  const kneeAt = thighAt * 0.86
  const calfAt = thighAt * 0.84
  const ankleAt = thighAt * 0.72
  const waistY = female ? 143 : 150
  return {
    thighAt, kneeAt, calfAt, ankleAt, waistY,
    outer: [
      [w.chest, 101], [w.chest * 0.985, 113],
      [w.waist + (w.chest - w.waist) * 0.42, 130],
      [w.waist, waistY],
      [w.waist + (w.hips - w.waist) * 0.62, 169],
      [w.hips, female ? 192 : 188],
      [Math.max(thighAt + w.thigh * 0.99, w.hips - 0.8), 210],
      [thighAt + w.thigh * 0.9, 236], [kneeAt + w.knee * 1.12, 264],
      [kneeAt + w.knee, 283], [calfAt + w.calf * 0.98, 304], [calfAt + w.calf * 1.02, 319],
      [calfAt + w.calf * 0.74, 343], [ankleAt + w.ankle, 366], [ankleAt + w.ankle * 1.05, 375],
      [ankleAt + 10, 385], [ankleAt + 13.2, 391],
    ],
    inner: [
      [ankleAt + 8, 394.5], [ankleAt - 2, 394], [ankleAt - 6, 390], [ankleAt - w.ankle * 1.1, 377],
      [ankleAt - w.ankle * 0.92, 364], [calfAt - w.calf * 0.72, 340], [calfAt - w.calf * 0.98, 315],
      [calfAt - w.calf * 0.78, 298], [kneeAt - w.knee * 0.9, 281], [kneeAt - w.knee * 0.98, 264],
      [Math.max(thighAt - w.thigh * 0.93, 1.6), 236], [Math.max(thighAt - w.thigh, 0.9), 212],
      [0, 203],
    ],
  }
}

/** Ruka malo odmaknuta od tela, sa šakom. */
function arm(w) {
  const elbowX = Math.max(w.shoulder + 1.5, w.waist + w.arm * 0.8 + 3)
  const wristX = Math.max(w.shoulder + 6.5, w.hips + w.forearm + 7, elbowX - 4)
  const outer = [
    [w.shoulder * 0.84, 73.5], [w.shoulder + 0.3, 81], [w.shoulder + 2.4, 92],
    [(w.shoulder + elbowX) / 2 + w.arm * 0.72, 114], [elbowX + w.forearm * 0.86, 138],
    [elbowX + w.forearm * 1.12 + 0.8, 152], [(elbowX + wristX) / 2 + w.forearm * 0.92, 170], [wristX + 4.6, 191],
  ]
  const hand = [
    [wristX + 6.6, 201], [wristX + 6.8, 211], [wristX + 4.6, 222], [wristX + 1.4, 227.5],
    [wristX - 1.6, 224], [wristX - 2.4, 214], [wristX - 5.4, 212.5], [wristX - 6.6, 205],
  ]
  const inner = [
    [wristX - 4, 192], [(elbowX + wristX) / 2 - w.forearm * 0.82, 171], [elbowX - w.forearm * 0.92, 152],
    [elbowX - w.forearm * 0.86, 138], [(w.shoulder + elbowX) / 2 - w.arm * 1.05, 116],
  ]
  return { outer, hand, inner, elbowX, wristX }
}

/** Sve što je potrebno za crtež: obris, trup bez ruku (za odeću) i položaj zglobova. */
export function bodyShape(options) {
  const female = options.figure === 'female'
  const w = measure(options)
  const legs = trunk(w, female)
  const limb = arm(w)
  // Vrat počinje ispod vilice, pa se spoj ne vidi
  const top = [[w.neck * 0.8, 40], [w.neck, 50], [w.neck * 1.06, 59.5], [w.neck * 1.8, 66.5], [w.shoulder * 0.62, 70]]
  // Pazuh ne sme da bude šire od ruke, inače se linije ukrste
  const armpit = [Math.min(w.chest + 0.8, w.shoulder - 3), 103]
  const half = [...top, ...limb.outer, ...limb.hand, ...limb.inner, armpit, ...legs.outer.slice(1), ...legs.inner]
  const trunkHalf = [...top, [w.shoulder * 0.86, 77], [w.shoulder * 0.86, 90], ...legs.outer, ...legs.inner]
  const both = (points) => curve([...points, ...mirror(points.slice(0, -1)).reverse()], true)
  return { w, female, legs, limb, outline: both(half), trunk: both(trunkHalf) }
}

/** Glava sa vilicom. Žensko lice je malo uže. */
export function headPath(female) {
  const k = female ? 0.93 : 1
  const right = [[0, 4], [10 * k, 6.8], [16 * k, 15], [16.6 * k, 27], [14.6 * k, 39], [9.4 * k, 49], [4 * k, 53.4]]
  const left = mirror(right.slice(1)).reverse()
  return curve([...right, ...left], true)
}
