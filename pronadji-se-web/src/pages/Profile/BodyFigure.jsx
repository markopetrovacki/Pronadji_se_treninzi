/**
 * Figura čiji oblik zavisi od BMI-ja, procenta masti i obima struka.
 * Ovo je ilustracija, a ne tačan prikaz tela.
 *
 * Sve mere su polovine širine tela u crtežu od 220 x 300, od ose u sredini.
 */
const BASE = {
  // Oblik pri BMI 22, i koliko se širi za svakih 10 jedinica BMI-ja
  male: {
    shape: { shoulder: 41, chest: 35, waist: 28, hips: 30, thigh: 14, calf: 9.5, arm: 8 },
    growth: { shoulder: 5, chest: 11, waist: 17, hips: 11, thigh: 5, calf: 2.5, arm: 3.5 },
    fat: 18,
  },
  female: {
    shape: { shoulder: 34, chest: 29, waist: 24, hips: 33, thigh: 15, calf: 9, arm: 6.5 },
    growth: { shoulder: 5, chest: 11, waist: 16, hips: 13, thigh: 6, calf: 2.5, arm: 3.5 },
    fat: 27,
  },
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/** Ne crtamo telo ispod zdravog BMI-ja, ma kakav cilj neko upisao. */
function widths({ figure, bmi, fat }) {
  const base = BASE[figure] ?? BASE.male
  const size = (clamp(bmi, 18.5, 40) - 22) / 10
  // Isti BMI sa manje masti znači više mišića: uži struk i šira ramena
  const expectedFat = base.fat + size * 12
  const softness = fat === null ? 0 : clamp((fat - expectedFat) / 10, -1, 1)
  const result = {}
  for (const part of Object.keys(base.shape)) {
    result[part] = base.shape[part] + base.growth[part] * size
  }
  result.waist += 3.5 * softness
  result.shoulder -= 2.5 * softness
  result.arm -= 0.8 * softness
  return result
}

/** Glatka zatvorena linija kroz tačke (Catmull-Rom u Bezijeove krive). */
function smooth(points) {
  const at = (index) => points[(index + points.length) % points.length]
  const round = (value) => Math.round(value * 10) / 10
  let path = `M${points[0].map(round)}`
  points.forEach((point, index) => {
    const [before, next, after] = [at(index - 1), at(index + 1), at(index + 2)]
    const first = [point[0] + (next[0] - before[0]) / 6, point[1] + (next[1] - before[1]) / 6]
    const second = [next[0] - (after[0] - point[0]) / 6, next[1] - (after[1] - point[1]) / 6]
    path += `C${first.map(round)} ${second.map(round)} ${next.map(round)}`
  })
  return `${path}Z`
}

const mirror = (points) => points.map(([x, y]) => [-x, y]).reverse()

function bodyPath(w) {
  const legCenter = Math.max(w.thigh + 1.5, w.hips - w.thigh - 1)
  const footCenter = legCenter * 0.82
  const right = [
    [9, 46], [9.5, 54], [w.shoulder * 0.6, 60.5], [w.shoulder - 2, 68], [w.shoulder, 79],
    [w.chest, 98], [w.waist, 132], [w.hips, 162], [w.hips - 0.5, 182],
    [legCenter + w.thigh * 0.62, 216], [footCenter + w.calf * 0.78, 236],
    [footCenter + w.calf, 254], [footCenter + 5.5, 284], [footCenter + 8, 295],
    [footCenter - 3, 297], [footCenter - 5, 286], [footCenter - w.calf * 0.72, 254],
    [footCenter - w.calf * 0.6, 234], [Math.max(1.5, legCenter - w.thigh * 0.8), 206],
    [1.2, 180],
  ]
  return smooth([...right, ...mirror(right)])
}

function armPath(w, side) {
  const top = Math.max(w.shoulder, w.chest) + w.arm * 0.75 + 3
  const bottom = Math.max(top + 5, w.hips + w.arm + 5, w.waist + w.arm + 7)
  const x = (y) => top + ((bottom - top) * (y - 70)) / 100
  const outline = [
    [x(68) - w.arm * 0.2, 68], [x(76) + w.arm * 0.75, 74], [x(86) + w.arm, 86], [x(100) + w.arm, 100], [x(122) + w.arm * 0.8, 122],
    [x(150) + w.arm * 0.6, 150], [x(168) + w.arm * 0.7, 166], [x(178), 178],
    [x(168) - w.arm * 0.7, 166], [x(150) - w.arm * 0.6, 150], [x(122) - w.arm * 0.75, 122],
    [x(100) - w.arm * 0.8, 100], [x(80) - w.arm * 0.75, 78],
  ]
  return smooth(outline.map(([px, py]) => [px * side, py]))
}

/** outline: isprekidana linija, za cilj i za praznu figuru */
export default function BodyFigure({ figure, bmi = 22, fat = null, outline = false, className }) {
  const w = widths({ figure, bmi, fat })
  const paint = outline
    ? { fill: 'none', stroke: '#ffffffd9', strokeWidth: 2, strokeDasharray: '6 4' }
    : { fill: 'var(--coral)' }
  return (
    <svg viewBox="-110 -2 220 304" className={className} aria-hidden="true" {...paint}>
      <ellipse cy="24" rx={18 + w.arm * 0.12} ry="22" />
      <path d={bodyPath(w)} />
      <path d={armPath(w, 1)} />
      <path d={armPath(w, -1)} />
    </svg>
  )
}
