import { useId } from 'react'
import { bodyShape, curve, headPath, mirror } from './bodyShape.js'

const BOX = '-100 -2 200 402'
// Boje su iste za sve, jer figura prikazuje oblik tela, a ne konkretnu osobu
const COLORS = {
  skin: ['#f3c7a5', '#dd9f78'],
  hair: '#4a3228',
  shade: '#8a4a2c',
  shorts: ['#c3b3e6', '#9079c6'],
}

/** Linija sa obe strane tela */
const Both = ({ points, ...line }) => (
  <>
    <path d={curve(points)} {...line} />
    <path d={curve(mirror(points))} {...line} />
  </>
)

/**
 * Figura čoveka čiji oblik zavisi od unetih obima, a bez njih od BMI-ja i procenta masti.
 * girths: vidi measure u bodyShape.js
 * outline: samo isprekidan obris, dok nema merenja
 * tint: jedna boja umesto kože i odeće (za male međufaze)
 * behind, front: obrisi drugih stanja, vidi Silhouette
 */
export default function BodyFigure({ figure, bmi = 22, fat = null, girths, outline = false, tint, behind, front, className }) {
  return (
    <svg viewBox={BOX} className={className} aria-hidden="true">
      {behind}
      {outline
        ? <Silhouette figure={figure} bmi={bmi} fat={fat} girths={girths} fill="none" stroke="#ffffffd9" strokeWidth="2" strokeDasharray="6 4" />
        : <Person figure={figure} bmi={bmi} fat={fat} girths={girths} tint={tint} />}
      {front}
    </svg>
  )
}

/** Samo obris tela u jednoj boji, da se dva stanja vide jedno preko drugog. */
export function Silhouette({ figure, bmi, fat, girths, head = true, ...paint }) {
  const id = useId()
  const { outline, female } = bodyShape({ figure, bmi, fat, girths })
  return (
    <g {...paint} strokeLinejoin="round">
      {/* Telo se crta tek od brade nadole, da linija vrata ne pređe preko lica */}
      <clipPath id={id}><path d="M-100 54H100V400H-100Z" /></clipPath>
      <path d={outline} clipPath={`url(#${id})`} />
      {head && <path d={headPath(female)} />}
    </g>
  )
}

function Person({ figure, bmi, fat, girths, tint }) {
  const id = useId()
  const { w, female, legs, limb, outline, trunk } = bodyShape({ figure, bmi, fat, girths })
  const [light, dark] = tint ? [tint, tint] : COLORS.skin
  const [cloth, clothDark] = tint ? [tint, tint] : COLORS.shorts
  const soft = { fill: 'none', stroke: tint ? '#ffffff' : COLORS.shade, strokeWidth: 1.3, strokeLinecap: 'round' }
  const muscle = 0.03 + w.lean * 0.5
  const waistband = female ? 160 : 163
  const hem = female ? 246 : 243

  return (
    <>
      <defs>
        {/* Ivice tela su tamnije, pa deluje zaobljeno */}
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="-60" x2="60" y1="0" y2="0">
          <stop offset="0" stopColor={dark} /><stop offset="0.3" stopColor={light} />
          <stop offset="0.62" stopColor={light} /><stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${id}c`} gradientUnits="userSpaceOnUse" x1="-42" x2="42" y1="0" y2="0">
          <stop offset="0" stopColor={clothDark} /><stop offset="0.35" stopColor={cloth} />
          <stop offset="0.65" stopColor={cloth} /><stop offset="1" stopColor={clothDark} />
        </linearGradient>
        <radialGradient id={`${id}b`}><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}t`}><path d={trunk} /></clipPath>
      </defs>

      {/* Senka na podu */}
      <ellipse cx="0" cy="393" rx={legs.ankleAt + 24} ry="4.5" fill="#000" opacity="0.16" />
      {female && !tint && <path d="M-17 20C-21 40 -20 58 -15 66C-8 71 8 71 15 66C20 58 21 40 17 20Z" fill={COLORS.hair} />}
      <path d={outline} fill={`url(#${id}s)`} />

      {/* Senka brade na vratu */}
      <path d={curve([[-w.neck + 1, 55], [0, 60.5], [w.neck - 1, 55]])} {...soft} strokeWidth="3.2" opacity="0.2" />

      <g {...soft}>
        {/* Ključne kosti, ruka uz telo, lakat */}
        <Both points={[[4, 73.5], [15, 71.5], [w.shoulder * 0.62, 73]]} opacity="0.32" />
        <Both points={[[w.chest + 0.4, 105], [w.chest - 2.4, 96], [w.chest - 1.5, 87]]} opacity="0.34" />
        <Both points={[[w.shoulder - 6, 79], [w.shoulder - 5, 94], [(w.shoulder + limb.elbowX) / 2 + 1, 106]]} opacity={muscle * 0.7} />
        <Both points={[[limb.elbowX - 4, 145], [limb.elbowX + 1, 147.5], [limb.elbowX + 4, 145]]} opacity="0.25" />
        <Both points={[[limb.wristX - 1, 213], [limb.wristX + 0.2, 221]]} opacity="0.4" />
        {!female && (
          <>
            {/* Grudi, sredina stomaka i trbušni mišići */}
            <Both points={[[2, 109], [11, 114.5], [w.chest * 0.66, 112.5], [w.chest * 0.92, 103]]} opacity={0.2 + muscle * 0.6} />
            <path d="M0 82V108" opacity={muscle * 0.8} />
            <path d="M0 114V156" opacity={muscle} />
            {[124, 135, 146].map((y) => <Both key={y} points={[[2, y], [8, y + 1.2], [12, y - 0.8]]} opacity={muscle * 0.75} />)}
            <Both points={[[w.waist * 0.56, 120], [w.waist * 0.58, 140], [w.waist * 0.5, 158]]} opacity={muscle * 0.7} />
            <Both points={[[w.chest * 0.56, 105.2], [w.chest * 0.58, 105.4]]} strokeWidth="3" opacity="0.45" />
          </>
        )}
        {female && (
          <>
            <path d="M0 122V150" opacity={muscle * 0.7} />
            <Both points={[[w.waist * 0.56, 126], [w.waist * 0.54, 142], [w.waist * 0.62, 157]]} opacity={muscle * 0.5} />
          </>
        )}
        <path d="M-1.2 152Q0 154.5 1.2 152" strokeWidth="1.8" opacity="0.5" />
        {/* Kolena i listovi */}
        <Both points={[[legs.kneeAt - 5, 272], [legs.kneeAt, 276], [legs.kneeAt + 5.4, 272]]} opacity="0.3" />
        <Both points={[[legs.kneeAt - 4, 262], [legs.kneeAt - 5, 268]]} opacity="0.22" />
        <Both points={[[legs.calfAt - 1, 290], [legs.calfAt + 0.4, 318], [legs.ankleAt + 0.6, 352]]} opacity={0.12 + muscle * 0.3} />
      </g>
      {w.belly > 0 && !tint && (
        <>
          <ellipse cx="0" cy="146" rx={w.waist * 0.72} ry="22" fill={`url(#${id}b)`} opacity={w.belly} />
          <path d={curve([[-w.waist * 0.7, 158], [0, 163.5], [w.waist * 0.7, 158]])} {...soft} strokeWidth="2" opacity={w.belly * 0.35} />
        </>
      )}

      {/* Odeća prati oblik tela, jer je isečena po njemu */}
      <g clipPath={`url(#${id}t)`}>
        <path d={`M-90 ${waistband}Q0 ${waistband + 5} 90 ${waistband}V${hem}Q${legs.kneeAt} ${hem + 3.5} 0 ${hem - 2}Q${-legs.kneeAt} ${hem + 3.5} -90 ${hem}Z`} fill={`url(#${id}c)`} />
        <path d={`M-90 ${waistband}Q0 ${waistband + 5} 90 ${waistband}V${waistband + 5}Q0 ${waistband + 10} -90 ${waistband + 5}Z`} fill={tint ? '#ffffff' : 'var(--coral)'} opacity={tint ? 0.35 : 1} />
        <path d={`M0 ${waistband + 9}V206`} fill="none" stroke="#000" strokeWidth="1" opacity="0.2" />
        {female && (
          <>
            <path d={`M-90 93C${-w.chest} 93 ${-w.chest * 0.78} 84 ${-w.chest * 0.66} 70H${-w.chest * 0.46}C${-w.chest * 0.42} 86 ${-w.chest * 0.2} 92 0 92C${w.chest * 0.2} 92 ${w.chest * 0.42} 86 ${w.chest * 0.46} 70H${w.chest * 0.66}C${w.chest * 0.78} 84 ${w.chest} 93 90 93V119Q0 125 -90 119Z`} fill={`url(#${id}c)`} />
            <Both points={[[2, 113], [w.chest * 0.42, 117.5], [w.chest * 0.84, 109]]} fill="none" stroke="#000" strokeWidth="1.2" opacity="0.2" />
            <path d="M-90 116.5Q0 122.5 90 116.5V120Q0 126 -90 120Z" fill={tint ? '#ffffff' : 'var(--coral)'} opacity={tint ? 0.35 : 1} />
          </>
        )}
      </g>

      <Head female={female} id={id} tint={tint} light={light} dark={dark} />
    </>
  )
}

function Head({ female, id, tint, light, dark }) {
  const line = { fill: 'none', stroke: tint ? '#ffffff' : COLORS.shade, strokeLinecap: 'round' }
  return (
    <>
      <ellipse cx="-16" cy="30" rx="2.8" ry="5" fill={dark} />
      <ellipse cx="16" cy="30" rx="2.8" ry="5" fill={dark} />
      <path d={headPath(female)} fill={tint ? light : `url(#${id}s)`} />
      {!tint && (
        <>
          {/* Lice je samo nagovešteno */}
          <g {...line}>
            <path d="M-10 25.5Q-6.5 23.5 -3.5 25.3M10 25.5Q6.5 23.5 3.5 25.3" stroke={COLORS.hair} strokeWidth="1.5" opacity="0.75" />
            <path d="M0.4 28V35.5Q-0.6 37.4 -2.6 36.6" strokeWidth="1.1" opacity="0.4" />
            <path d="M-4.4 42.6Q0 45 4.4 42.6" strokeWidth="1.5" opacity="0.6" />
          </g>
          <ellipse cx="-6.6" cy="29.4" rx="1.6" ry="1.5" fill="#3b2a24" />
          <ellipse cx="6.6" cy="29.4" rx="1.6" ry="1.5" fill="#3b2a24" />
          {female
            ? <path d="M-17.4 33C-19 10 -9 1 0 1C9 1 19 10 17.4 33C15.5 25 13.5 17 6 11.5C0 17 -12 18 -17.4 33Z" fill={COLORS.hair} />
            : <path d="M-17 25C-19 8 -9 0.6 1 0.8C11 1 18.6 8 17 25C16 21 15.4 17.6 13.4 14.8C6 16 -4 15.8 -11 12.4C-14 15.6 -15.8 20 -17 25Z" fill={COLORS.hair} />}
        </>
      )}
    </>
  )
}
