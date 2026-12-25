/** Koliko gotov plan odgovara profilu. Nivo je najvažniji, zbog bezbednosti. */
function score(plan, profile) {
  return (plan.experience === (profile.experience ?? 'beginner') ? 8 : 0)
    + (plan.goal === profile.goal ? 4 : 0)
    + (plan.place === profile.place ? 2 : 0)
    + (plan.days_per_week === profile.days_per_week ? 1 : 0)
}

export const sortByFit = (plans, profile) =>
  plans.toSorted((a, b) => score(b, profile) - score(a, profile))

/** Predlog mora da odgovara iskustvu; bez takvog plana nema predloga. */
export const bestPlan = (plans, profile) =>
  sortByFit(plans.filter((plan) => plan.experience === (profile.experience ?? 'beginner')), profile)[0] ?? null
