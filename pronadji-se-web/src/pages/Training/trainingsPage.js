/** Moji treninzi postoje na dva mesta, sa istim sadržajem: u planu treninga i u trenerskom panelu */
const PLAN_PAGE = { path: '/moj-plan/kalendar', hash: '#treninzi' }
export const TRAINER_PAGE = { path: '/trener/treninzi', hash: '' }

/**
 * Adresa dela „Moji treninzi“.
 * id: 'novi', broj treninga, ili prazno za samu listu. params: ostalo iz adrese, npr. izabrani dan
 */
export function trainingsPage(id, params, { path, hash } = PLAN_PAGE) {
  const next = new URLSearchParams(params)
  if (id) next.set('sablon', id)
  else next.delete('sablon')
  const query = next.toString()
  return `${path}${query ? `?${query}` : ''}${hash}`
}
