import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { addPostImage, createPost, getEditorPost, updatePost } from '../../adminApi.js'
import { api } from '../../api.js'
import { FormError, SelectField, TextArea, TextField } from '../../components/form/fields.jsx'
import ImageButton from '../../components/ImageButton.jsx'
import { today } from '../../dates.js'
import { SPORT_NAMES, SPORT_TAGS, coverOf } from '../../posts.js'
import { useLoad } from '../../useLoad.js'
import PostText from '../Blog/PostText.jsx'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page } from './AdminPanel.jsx'
import {
  ALT, SITE_IMAGES, TOOLS, applyTool, contentOf, errorsOf, formOf, isImage, momentOf, stateLabel, stateOf,
  tagsOf, toggleTag,
} from './postForm.js'
import styles from './Admin.module.css'

const NEW = 'nova'
// Nesačuvan tekst ostaje dok je sajt otvoren, i kada se slučajno pređe na drugu stranicu
const unsaved = new Map()

export default function PostEditor() {
  const { id } = useParams()
  const { data, error, reload } = useLoad(async () => {
    const [post, categories] = await Promise.all([id === NEW ? null : getEditorPost(id), api('/post-categories')])
    return { id, post, categories }
  }, id)
  if (data?.id !== id) return <Loading error={error} onRetry={reload} />
  if (id !== NEW && !data.post) {
    return (
      <Page title="Objava ne postoji" text="Možda je obrisana, ili je tuđa.">
        <Link to="/admin/objave" className="button button-coral">Sve objave</Link>
      </Page>
    )
  }
  return <Editor key={id} id={id} first={data.post} categories={data.categories} />
}

function Editor({ id, first, categories }) {
  const navigate = useNavigate()
  const { state: arrived } = useLocation()
  const [post, setPost] = useState(first)
  const [form, setForm] = useState(() => unsaved.get(id) ?? formOf(first))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(arrived?.notice ?? (unsaved.has(id) ? 'Vraćen je tekst koji nije bio sačuvan.' : ''))
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(false)
  const [coverError, setCoverError] = useState('')
  const formElement = useRef(null)

  const changed = JSON.stringify(form) !== JSON.stringify(formOf(post))
  useEffect(() => {
    if (changed) unsaved.set(id, form)
    else unsaved.delete(id)
  }, [id, form, changed])
  useEffect(() => {
    if (!changed) return
    // Zatvaranje taba: browser sam pita da li sigurno želiš da odeš
    const ask = (event) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [changed])

  const set = (name, value) => {
    setForm((old) => ({ ...old, [name]: value }))
    setNotice('')
    if (errors[name]) setErrors((old) => ({ ...old, [name]: undefined }))
  }
  const field = (name) => ({ name, value: form[name], error: errors[name], onChange: (event) => set(name, event.target.value) })

  /** status: 'draft', 'published' ili undefined kada stanje ostaje isto */
  const save = async (status, text, now) => {
    if (busy) return
    const values = now ? { ...form, day: '', time: '' } : form
    const found = errorsOf(values)
    setErrors(found)
    setError('')
    if (Object.keys(found).length) {
      setPreview(false)
      setError('Proveri obeležena polja.')
      setTimeout(() => formElement.current?.querySelector('[aria-invalid]')?.focus())
      return
    }
    const data = contentOf(values)
    if (status) data.status = status
    const moment = momentOf(values)
    const wasPublic = post?.published_at && new Date(post.published_at) <= new Date()
    // Datum se šalje kad je zakazan, ili kad se zakazivanje ukida. Već objavljena objava zadržava svoj datum.
    if (moment) data.published_at = moment
    else if (status === 'published' && !wasPublic) data.published_at = null
    setBusy(true)
    try {
      const saved = await (post ? updatePost(post.id, data) : createPost(data))
      unsaved.delete(id)
      if (!post) {
        // Isti prozor nastavlja da uređuje objavu, sada na njenoj adresi
        navigate(`/admin/objave/${saved.id}`, { replace: true, state: { notice: text } })
        return
      }
      setPost(saved)
      setForm(formOf(saved))
      setNotice(text)
    } catch (problem) {
      setErrors(problem.fields ?? {})
      setError(problem.message)
    }
    setBusy(false)
  }

  const state = stateOf(post)
  const category = categories.find((item) => item.id === Number(form.category_id))
  const cover = coverOf({ cover_url: isImage(form.cover_url.trim()) ? form.cover_url.trim() : null, category: category ?? { slug: '' } })
  const scheduled = Boolean(form.day || form.time)

  return (
    <Page
      title={post ? 'Uredi objavu' : 'Nova objava'}
      side={(
        <div className={panel.tabs} role="group" aria-label="Prikaz">
          <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Pisanje</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>Pregled</button>
        </div>
      )}
    >
      <Link to="/admin/objave" className={panel.link}>← Sve objave</Link>
      <form ref={formElement} className={styles.editor} noValidate onSubmit={(event) => event.preventDefault()}>
        <div className={`${panel.card} ${styles.main}`}>
          {preview ? <Preview form={form} cover={cover} category={category} /> : (
            <>
              <TextField label="Naslov" maxLength={200} placeholder="npr. Kako da trčiš zimi" {...field('title')} />
              <TextArea label="Kratak uvod" rows={2} maxLength={300} help={`Jedna ili dve rečenice ispod naslova i na početku. ${form.excerpt.length}/300`} {...field('excerpt')} />
              <Text value={form.body} error={errors.body} onChange={(value) => set('body', value)} />
            </>
          )}
        </div>

        <aside className={styles.aside}>
          <section className={panel.card}>
            <h2>Objavljivanje</h2>
            <p className={styles.labels}><span className={styles[state]}>{post ? stateLabel(post) : 'Još nije sačuvano'}</span></p>
            {state !== 'published' && (
              <>
                <div className={styles.when}>
                  <TextField label="Dan" type="date" min={today()} {...field('day')} error={undefined} />
                  <TextField label="Sat" type="time" {...field('time')} error={undefined} />
                </div>
                {errors.day ? <FormError>{errors.day}</FormError> : <p className={styles.muted}>Prazno znači da se objavljuje čim klikneš na dugme.</p>}
              </>
            )}
            <FormError>{error}</FormError>
            <p role="status" className={notice ? styles.notice : undefined}>{notice}</p>
            <div className={styles.saves}>
              {state === 'draft' && (
                <>
                  <button type="button" className="button button-coral" disabled={busy} onClick={() => save('published', scheduled ? 'Objava je zakazana.' : 'Objava je na sajtu.')}>{scheduled ? 'Zakaži objavu' : 'Objavi'}</button>
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => save('draft', 'Nacrt je sačuvan.', true)}>Sačuvaj nacrt</button>
                </>
              )}
              {state === 'scheduled' && (
                <>
                  <button type="button" className="button button-coral" disabled={busy || !changed || !scheduled} onClick={() => save(undefined, 'Izmene su sačuvane.')}>Sačuvaj izmene</button>
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => save('published', 'Objava je na sajtu.', true)}>Objavi odmah</button>
                </>
              )}
              {state === 'published' && (
                <>
                  <button type="button" className="button button-coral" disabled={busy || !changed} onClick={() => save(undefined, 'Izmene su na sajtu.')}>Sačuvaj izmene</button>
                  <Link to={`/blog/${post.slug}`} className="button button-outline">Pogledaj na sajtu</Link>
                </>
              )}
              {state !== 'draft' && <button type="button" className={panel.link} disabled={busy} onClick={() => save('draft', 'Objava je sada nacrt i ne vidi se na sajtu.', true)}>Vrati u nacrt</button>}
            </div>
          </section>

          <section className={panel.card}>
            <h2>Sport i teme</h2>
            <SelectField label="Sport" placeholder="Izaberi sport" options={categories.map((item) => ({ value: item.id, label: SPORT_NAMES[item.slug] ?? item.name }))} {...field('category_id')} />
            <TextField label="Teme" maxLength={400} placeholder="npr. Tehnika, Oporavak" help="Odvoji ih zarezom. Najviše 10." {...field('tags')} />
            {category && SPORT_TAGS[category.slug] && (
              <div className={styles.chips} role="group" aria-label="Teme sa stranice ovog sporta">
                {SPORT_TAGS[category.slug].map((tag) => (
                  <button key={tag} type="button" aria-pressed={tagsOf(form.tags).some((item) => item.toLowerCase() === tag.toLowerCase())} onClick={() => set('tags', toggleTag(form.tags, tag))}>{tag}</button>
                ))}
              </div>
            )}
          </section>

          <section className={panel.card}>
            <h2>Glavna slika</h2>
            <img src={cover} alt="Izabrana slika" className={styles.cover} />
            <div className={styles.coverActions}>
              <ImageButton className="button button-outline button-small" onError={setCoverError} onImage={async (image) => set('cover_url', (await addPostImage(image)).url)}>
                {form.cover_url ? 'Promeni sliku' : 'Dodaj sliku'}
              </ImageButton>
              {form.cover_url && <button type="button" className={panel.link} onClick={() => set('cover_url', '')}>Ukloni</button>}
            </div>
            <FormError>{coverError || errors.cover_url}</FormError>
            <p className={styles.muted}>JPG, PNG ili WebP sa računara ili telefona. Bez svoje slike objava dobija sliku sporta.</p>
            <details className={styles.gallery}>
              <summary>Izaberi sliku sa sajta</summary>
              <div>
                {SITE_IMAGES.map((url) => (
                  <button key={url} type="button" aria-label={`Slika ${url.split('/').pop().replace('.webp', '')}`} aria-pressed={form.cover_url === url} onClick={() => set('cover_url', url)}>
                    <img src={url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            </details>
          </section>
        </aside>
      </form>
    </Page>
  )
}

/** Tekst u Markdown formatu, sa dugmadima koja sama upisuju oznake. */
function Text({ value, error, onChange }) {
  const box = useRef(null)
  const selection = useRef(null)
  const [imageError, setImageError] = useState('')
  // Dok se slika šalje, autor može da nastavi da piše, pa je potreban poslednji tekst
  const latest = useRef(value)
  latest.current = value
  // Posle umetanja oznake kursor ostaje na umetnutom tekstu
  useEffect(() => {
    if (!selection.current) return
    const area = box.current.querySelector('textarea')
    area.focus()
    area.setSelectionRange(...selection.current)
    selection.current = null
  }, [value])

  const use = (tool) => {
    const area = box.current.querySelector('textarea')
    const { text, start, end } = applyTool(value, area.selectionStart, area.selectionEnd, tool)
    selection.current = [start, end]
    onChange(text)
  }
  /** Ubacuje sliku na mesto kursora i označava njen opis, da odmah može da se napiše */
  const addImage = async (image) => {
    const { url } = await addPostImage(image)
    const area = box.current?.querySelector('textarea')
    if (!area) return // u međuvremenu je otvoren „Pregled“
    const { text, start } = applyTool(latest.current, area.selectionStart, area.selectionEnd, { insert: `![${ALT}](${url})` })
    const from = text.lastIndexOf(`![${ALT}](${url})`, start) + 2
    selection.current = [from, from + ALT.length]
    onChange(text)
  }
  const words = value.trim() ? value.trim().split(/\s+/).length : 0
  return (
    <div ref={box} className={styles.text}>
      <div className={styles.toolbar} role="toolbar" aria-label="Oznake u tekstu">
        {TOOLS.map((tool) => (
          <button key={tool.label} type="button" onClick={() => use(tool)}>{tool.label}</button>
        ))}
        <ImageButton onError={setImageError} onImage={addImage}>Dodaj sliku</ImageButton>
      </div>
      <FormError>{imageError}</FormError>
      <TextArea label="Tekst" name="body" rows={22} maxLength={100000} value={value} error={error} help={`Između pasusa ostavi prazan red. Reči: ${words}`} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

function Preview({ form, cover, category }) {
  return (
    <article className={styles.preview}>
      {category && <p className={styles.muted}>{SPORT_NAMES[category.slug] ?? category.name}</p>}
      <h2>{form.title || 'Bez naslova'}</h2>
      {form.excerpt && <p>{form.excerpt}</p>}
      <img src={cover} alt="" />
      {form.body.trim() ? <PostText body={form.body} /> : <p className={styles.muted}>Tekst još nije napisan.</p>}
    </article>
  )
}
