// Računa primer puta do cilja za odeljak „Tvoj profil“. Orijentaciono, nije medicinski savet.
import { bmiFrom } from '../../body.js'

const HEALTHY_FAT = { male: 18, female: 25 }
const LOWEST_BMI = 20
// Najviše 6 % telesne mase za tri meseca, da put ne obećava prebrzu promenu
const QUARTER_CHANGE = 0.06

/** Ciljna masa i procenti: { weight, fat, muscle } */
export function goalFor({ height, weight, fat, muscle, figure, goal }) {
  if (goal === 'muscle') {
    // Ko već ima višak kilograma, menja mast za mišiće i ostaje na istoj masi
    if (bmiFrom(weight, height) >= 27) return { weight, fat: Math.max(fat - 3, 8), muscle: muscle + 3 }
    const next = weight * 1.04
    const share = (percent, part) => ((percent / 100) * weight + part * (next - weight)) / next * 100
    return { weight: next, fat: share(fat, 0.2), muscle: share(muscle, 0.8) }
  }
  const target = Math.min(fat, HEALTHY_FAT[figure])
  const lean = weight * (1 - fat / 100)
  const lowest = Math.min(weight, LOWEST_BMI * (height / 100) ** 2)
  const next = Math.max(lean / (1 - target / 100), lowest)
  // Mišići se čuvaju, a gubi se samo mast
  return { weight: next, fat: (1 - lean / next) * 100, muscle: (muscle * weight) / next }
}

/** Danas, 3 meseca, 6 meseci i cilj */
export function pathTo(now, goal) {
  const change = Math.abs(goal.weight - now.weight) / now.weight
  const quarter = Math.min(1 / 3, change ? QUARTER_CHANGE / change : 1)
  const at = (part) => {
    const between = (field) => now[field] + (goal[field] - now[field]) * part
    return { weight: between('weight'), fat: between('fat'), muscle: between('muscle') }
  }
  return [['Danas', at(0)], ['3 meseca', at(quarter)], ['6 meseci', at(quarter * 2)], ['Cilj', at(1)]]
}
