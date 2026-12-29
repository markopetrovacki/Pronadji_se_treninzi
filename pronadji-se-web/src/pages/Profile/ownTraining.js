// Podaci o treninzima za stranicu Moj profil: ova nedelja, statistika i ukupan broj.
import { api } from '../../api.js'
import { addDays, mondayOf, today } from '../../dates.js'
import { getWorkouts } from '../../planApi.js'
import { isDone } from '../../training.js'

const WEEKS = 26

/** { workouts, totals }: treninzi poslednjih 26 nedelja, sa tekućom, i zbir od početka */
export async function loadTraining() {
  const monday = mondayOf(today())
  const [workouts, totals] = await Promise.all([
    getWorkouts(addDays(monday, (1 - WEEKS) * 7), addDays(monday, 6)),
    api('/workout-totals'),
  ])
  return { workouts, totals }
}

export const inWeek = (workouts, monday) => {
  const sunday = addDays(monday, 6)
  return workouts.filter((item) => item.scheduled_on >= monday && item.scheduled_on <= sunday)
}

/** Koliko je planirano, urađeno, preostalo i propušteno */
export function sumUp(workouts) {
  const done = workouts.filter(isDone).length
  const missed = workouts.filter((item) => item.status === 'missed').length
  return {
    planned: workouts.length,
    done,
    missed,
    left: workouts.length - done - missed,
    percent: workouts.length ? Math.round((done / workouts.length) * 100) : 0,
  }
}
