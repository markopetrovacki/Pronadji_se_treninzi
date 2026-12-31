// Pravila za pisanje objave: stanje, polja forme i umetanje oznaka u tekst.
import { dayOf, timeOf, toMoment } from '../../dates.js'
import { formatDate } from '../../format.js'

/** draft: nacrt, scheduled: čeka svoje vreme, published: vidi se na sajtu */
export function stateOf(post) {
  if (!post || post.status === 'draft') return 'draft'
  return new Date(post.published_at) > new Date() ? 'scheduled' : 'published'
}

export const stateLabel = (post) => ({
  draft: 'Nacrt',
  scheduled: `Zakazano za ${post.published_at && `${formatDate(post.published_at)} u ${timeOf(post.published_at)}`}`,
  published: `Objavljeno ${post.published_at && formatDate(post.published_at)}`,
})[stateOf(post)]

export const formOf = (post) => ({
  title: post?.title ?? '',
  excerpt: post?.excerpt ?? '',
  body: post?.body ?? '',
  category_id: post?.category.id ?? '',
  tags: post?.tags.join(', ') ?? '',
  cover_url: post?.cover_url ?? '',
  // Dan i sat zakazane objave; prazno = objavi odmah
  day: stateOf(post) === 'scheduled' ? dayOf(post.published_at) : '',
  time: stateOf(post) === 'scheduled' ? timeOf(post.published_at) : '',
})

/** „Snaga, snaga,  Tehnika“ -> ['Snaga', 'Tehnika'] */
export function tagsOf(text) {
  const tags = new Map()
  for (const tag of text.split(',').map((part) => part.trim()).filter(Boolean)) {
    if (!tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag)
  }
  return [...tags.values()]
}

/** Uključuje ili isključuje jednu temu u polju sa temama */
export function toggleTag(text, tag) {
  const tags = tagsOf(text)
  const has = tags.some((item) => item.toLowerCase() === tag.toLowerCase())
  return (has ? tags.filter((item) => item.toLowerCase() !== tag.toLowerCase()) : [...tags, tag]).join(', ')
}

// http://localhost: slike dodate dok sajt radi na tvom računaru
export const isImage = (url) => /^(https:\/\/|\/slike\/|http:\/\/localhost:8000\/uploads\/)[^\s"'<>]+$/.test(url)

export function errorsOf(form) {
  const tags = tagsOf(form.tags)
  const errors = {
    title: !form.title.trim() && 'Upiši naslov.',
    body: !form.body.trim() && 'Upiši tekst objave.',
    category_id: !form.category_id && 'Izaberi sport.',
    tags: (tags.length > 10 && 'Najviše 10 tema.') || (tags.some((tag) => tag.length > 60) && 'Tema može da ima najviše 60 znakova.'),
    cover_url: form.cover_url.trim() && !isImage(form.cover_url.trim()) && 'Ova slika ne može da se koristi. Dodaj je ponovo.',
    day: (form.day || form.time) && (
      !form.day || !form.time ? 'Izaberi i dan i sat.'
        : new Date(`${form.day}T${form.time}`) <= new Date() && 'Izaberi vreme u budućnosti, ili obriši datum da objaviš odmah.'
    ),
  }
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}

/** Podaci za backend, bez stanja i datuma objave */
export const contentOf = (form) => ({
  title: form.title.trim(),
  excerpt: form.excerpt.trim() || null,
  body: form.body.trim(),
  category_id: Number(form.category_id),
  tags: tagsOf(form.tags),
  cover_url: form.cover_url.trim() || null,
})

export const momentOf = (form) => (form.day && form.time ? toMoment(form.day, form.time) : null)

// ---------- OZNAKE U TEKSTU ----------

/** inline: oko označenih reči; block: na početku svakog označenog reda (single: samo prvog); insert: ceo primer u novom pasusu */
export const TOOLS = [
  { label: 'Podnaslov', block: '## ', single: true, example: 'Podnaslov' },
  { label: 'Podebljano', inline: ['**', '**'], example: 'važna reč' },
  { label: 'Lista', block: '- ', example: 'stavka' },
  { label: 'Pravila 1, 2, 3', insert: '1. **Prvo pravilo**\n   Objašnjenje.\n2. **Drugo pravilo**\n   Objašnjenje.' },
  { label: 'Istaknuta rečenica', block: '> ', example: 'Rečenica koju želiš da istakneš.' },
  { label: 'Savet trenera', insert: '> **Savet trenera**\n>\n> Tekst saveta.' },
  { label: 'Link', inline: ['[', '](https://)'], example: 'tekst linka' },
]

/** Vraća nov tekst i šta u njemu treba da bude označeno: { text, start, end } */
export function applyTool(text, start, end, tool) {
  const selected = text.slice(start, end)
  if (tool.inline) {
    const [before, after] = tool.inline
    const middle = selected || tool.example
    return {
      text: text.slice(0, start) + before + middle + after + text.slice(end),
      start: start + before.length,
      end: start + before.length + middle.length,
    }
  }
  // Pasusi moraju da budu odvojeni praznim redom, inače se spoje sa susednim tekstom
  const from = tool.insert ? end : text.lastIndexOf('\n', start - 1) + 1
  const lineEnd = text.indexOf('\n', end)
  const to = tool.insert || lineEnd === -1 ? (tool.insert ? end : text.length) : lineEnd
  const lines = text.slice(from, to)
  const block = tool.insert ?? (lines.trim() ? lines : tool.example).split('\n')
    .map((line, index) => (line.trim() && !(tool.single && index) ? tool.block + line : line)).join('\n')
  const head = text.slice(0, from)
  const tail = text.slice(to)
  const before = !head.trim() ? '' : head.endsWith('\n\n') ? '' : head.endsWith('\n') ? '\n' : '\n\n'
  // Posle celog primera kursor ide u nov pasus, da sledeća oznaka ne uđe u njega
  const after = !tail.trim() ? (tool.insert ? '\n\n' : '') : tail.startsWith('\n\n') ? '' : tail.startsWith('\n') ? '\n' : '\n\n'
  const first = head.length + before.length
  const last = first + block.length
  const result = head + before + block + after + tail
  if (tool.insert) return { text: result, start: last + after.length, end: last + after.length }
  return { text: result, start: first, end: last }
}

// ---------- SLIKE ----------

/** Privremen opis slike dodate u tekst. Vidi se ispod slike, pa ga autor menja. */
export const ALT = 'Opis slike'

/** Slike iz public/slike/objave. Kada tamo dodaš novu, upiši njeno ime i ovde. */
export const SITE_IMAGES = [
  'bonton', 'cucanj', 'ishrana', 'istezanje', 'istezanje-kuca', 'kutak', 'ledja', 'mobilnost',
  'mrtvo-dizanje', 'muscle-up', 'patike', 'plank', 'polumaraton', 'san', 'sklek', 'tegovi-kuca',
  'trbusnjaci', 'trcanje-par', 'trcanje-zima',
].map((name) => `/slike/objave/${name}.webp`)
