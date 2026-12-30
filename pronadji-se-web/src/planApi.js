// Pozivi backenda za plan, treninge, vežbe, šablone i gotove planove.
import { api } from './api.js'

// ---------- PLAN I TRENINZI ----------

/** Iste pozive koriste vlasnik plana i njegov trener. Razlikuje se samo početak adrese. */
const planCalls = (base) => ({
  getPlans: () => api(`${base}/plans`),
  /** Sa id menja postojeći plan, a bez njega pravi novi. */
  savePlan: (data, id) =>
    api(id ? `${base}/plans/${id}` : `${base}/plans`, { method: id ? 'PATCH' : 'POST', body: data }),
  /** Svi treninzi od prvog do poslednjeg dana („2026-12-01“). proposed: i predlozi trenera koji čekaju odobrenje */
  getWorkouts: (first, last, { proposed = false } = {}) =>
    api(`${base}/workouts?first=${first}&last=${last}${proposed ? '&proposed=true' : ''}`),
  getWorkout: (id) => api(`${base}/workouts/${id}`),
  addWorkout: (data) => api(`${base}/workouts`, { method: 'POST', body: data }),
  updateWorkout: (id, content) => api(`${base}/workouts/${id}`, { method: 'PUT', body: content }),
  moveWorkout: (id, data) => api(`${base}/workouts/${id}/move`, { method: 'POST', body: data }),
  deleteWorkout: (id) => api(`${base}/workouts/${id}`, { method: 'DELETE' }),
})

export const ownPlan = planCalls('')
/** Plan klijenta, za trenera: clientPlan(id).getWorkouts(...) */
export const clientPlan = (collaborationId) => planCalls(`/trainer/clients/${collaborationId}`)

export const {
  getPlans, savePlan, getWorkouts, getWorkout, addWorkout, updateWorkout, moveWorkout, deleteWorkout,
} = ownPlan

/** Klijentov odgovor na trening koji je predložio trener */
export const acceptWorkout = (id) => api(`/workouts/${id}/accept`, { method: 'POST' })
export const rejectWorkout = (id) => api(`/workouts/${id}/reject`, { method: 'POST' })

/** Samo vlasnik može da obriše plan */
export const deletePlan = (id) => api(`/plans/${id}`, { method: 'DELETE' })

/** Plan „Od kauča do 5 km“. data: { starts_on, weekdays: [1, 3, 6] }, 1 = ponedeljak */
export const startRunningPlan = (data) => api('/plans/running', { method: 'POST', body: data })

// ---------- UPIS URAĐENOG ----------

export const startWorkout = (id) => api(`/workouts/${id}/start`, { method: 'POST' })
export const saveSet = (id, setId, values) =>
  api(`/workouts/${id}/sets/${setId}`, { method: 'PUT', body: values })
export const clearSet = (id, setId) => api(`/workouts/${id}/sets/${setId}`, { method: 'DELETE' })
/** Serija preko plana */
export const addSet = (id, itemId, values) =>
  api(`/workouts/${id}/exercises/${itemId}/sets`, { method: 'POST', body: values })
export const getPrevious = (id) => api(`/workouts/${id}/previous`)
export const finishWorkout = (id, data) => api(`/workouts/${id}/finish`, { method: 'POST', body: data })

// ---------- ISTORIJA I STATISTIKA ----------

/** filters: { first, last, type, status, limit }; prazni se ne šalju */
export const getHistory = (filters) =>
  api(`/workout-history?${new URLSearchParams(Object.entries(filters).filter(([, value]) => value))}`)
export const getStats = (weeks) => api(`/workout-stats?weeks=${weeks}`)

// ---------- ŠABLONI ----------

export const getTemplates = () => api('/templates')
export const getTemplate = (id) => api(`/templates/${id}`)
export const saveTemplate = (data, id) =>
  api(id ? `/templates/${id}` : '/templates', { method: id ? 'PUT' : 'POST', body: data })
export const copyTemplate = (id) => api(`/templates/${id}/copy`, { method: 'POST' })
export const deleteTemplate = (id) => api(`/templates/${id}`, { method: 'DELETE' })

// ---------- VEŽBE ----------

export const searchExercises = (params) => api(`/exercises?limit=100&${new URLSearchParams(params)}`)
/** Sve vežbe koje korisnik vidi; backend ih šalje po 100 */
export async function getAllExercises() {
  const all = []
  for (;;) {
    const page = await searchExercises({ offset: all.length })
    all.push(...page)
    if (page.length < 100) return all
  }
}
export const saveExercise = (data, id) =>
  api(id ? `/exercises/${id}` : '/exercises', { method: id ? 'PATCH' : 'POST', body: data })
export const deleteExercise = (id) => api(`/exercises/${id}`, { method: 'DELETE' })

// ---------- GOTOVI PLANOVI ----------

export const getSuggestedPlans = () => api('/suggested-plans')
export const getSuggestedPlan = (id) => api(`/suggested-plans/${id}`)
export const takeSuggestedPlan = (id, data) =>
  api(`/suggested-plans/${id}/use`, { method: 'POST', body: data })
