import BodyFigure, { Silhouette } from './BodyFigure.jsx'

const NOW = 'var(--coral)'
const PASSED = '#58e08f'

/**
 * Figura cilja sa linijom trenutnog stanja.
 * start, now, goal: { bmi, fat, girths }; start može i da ne postoji
 *
 * Kad se mršavi, sadašnje telo je veće od cilja i viri iza njega. Kad se dobija masa, sadašnje telo je
 * manje, pa se njegova linija crta preko figure. Zeleno je put koji je već pređen.
 */
export default function GoalFigure({ figure, start, now, goal }) {
  const losing = goal.bmi <= now.bmi
  const passed = start && (losing ? start.bmi > now.bmi : start.bmi < now.bmi)
  const lines = (
    <>
      {passed && <Silhouette figure={figure} {...start} head={losing} fill={losing ? PASSED : 'none'} fillOpacity="0.35" stroke={PASSED} strokeWidth="1.6" strokeDasharray="3 3" />}
      <Silhouette figure={figure} {...now} head={losing} fill={losing ? NOW : 'none'} fillOpacity="0.75" stroke={losing ? '#ff8b8b' : NOW} strokeWidth="2" />
    </>
  )
  return <BodyFigure figure={figure} {...goal} behind={losing ? lines : null} front={losing ? null : lines} />
}

/** Da li na slici postoji pređeni deo puta, za objašnjenje boja ispod nje */
export const hasPassed = ({ start, now, goal }) =>
  Boolean(start) && (goal.bmi <= now.bmi ? start.bmi > now.bmi : start.bmi < now.bmi)
