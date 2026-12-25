import { relationTo } from '../../trainers.js'
import { getOwnTrainer, getRequests, getTrainer } from '../../trainersApi.js'

/**
 * Trener i odnos prijavljenog korisnika prema njemu:
 * none | pending (čeka odgovor) | mine (moj trener) | other (već ima drugog) | self (to sam ja)
 */
export async function loadTrainer(id, user) {
  const [trainer, requests, own] = await Promise.all([
    getTrainer(id),
    user ? getRequests() : [],
    user?.is_trainer ? getOwnTrainer() : null,
  ])
  if (!trainer) return { trainer: null }
  return { trainer, relation: own?.id === trainer.id ? 'self' : relationTo(trainer.id, requests) }
}
