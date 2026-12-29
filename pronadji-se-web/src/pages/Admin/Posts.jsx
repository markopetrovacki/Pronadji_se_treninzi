import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { POSTS_PAGE, deletePost, getEditorPosts, setFeatured } from '../../adminApi.js'
import { useAuth } from '../../auth.jsx'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { SearchField } from '../../components/filters.jsx'
import { FormError } from '../../components/form/fields.jsx'
import { SPORT_COLORS, SPORT_NAMES, coverOf } from '../../posts.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page } from './AdminPanel.jsx'
import { stateLabel, stateOf } from './postForm.js'
import styles from './Admin.module.css'

const TABS = [['', 'Sve'], ['published', 'Objavljene'], ['draft', 'Nacrti']]

/** Administrator vidi sve objave, a autor samo svoje. */
export default function Posts() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [problem, setProblem] = useState('')
  const status = TABS.some(([value]) => value === params.get('stanje')) ? params.get('stanje') : ''
  const search = (params.get('search') ?? '').slice(0, 80)
  const key = `${status}|${search}`
  const { data, error, reload, setData } = useLoad(async () => {
    const items = await getEditorPosts({ status, search })
    return { key, items, more: items.length === POSTS_PAGE }
  }, key)

  const change = (name, value) => setParams((old) => {
    const next = new URLSearchParams(old)
    if (value) next.set(name, value)
    else next.delete(name)
    return next
  }, { replace: true, preventScrollReset: true })
  const loadMore = async () => {
    const next = await getEditorPosts({ status, search, offset: data.items.length })
    setData({ key, items: [...data.items, ...next], more: next.length === POSTS_PAGE })
  }
  const replace = (post) => setData({ ...data, items: data.items.map((item) => (item.id === post.id ? post : item)) })
  const feature = async (post) => {
    setProblem('')
    try {
      replace(await setFeatured(post.id, !post.is_featured))
    } catch (failed) {
      setProblem(failed.message)
    }
  }
  const remove = async (post) => {
    await deletePost(post.id)
    setData({ ...data, items: data.items.filter((item) => item.id !== post.id) })
  }

  return (
    <Page
      title={user.is_admin ? 'Objave' : 'Moje objave'}
      text="Nacrt vidiš samo u ovom delu. Zakazana objava se sama pojavljuje u svoje vreme."
      side={<div className={panel.actions}><Link to="/admin/objave/nova" className="button button-coral">+ Nova objava</Link></div>}
    >
      <div className={styles.tools}>
        <div className={panel.tabs} role="group" aria-label="Stanje objave">
          {TABS.map(([value, label]) => <button key={value} type="button" aria-pressed={status === value} onClick={() => change('stanje', value)}>{label}</button>)}
        </div>
        <SearchField label="Pretraži objave" placeholder="Pretraži po naslovu..." value={search} onChange={(text) => change('search', text)} />
      </div>
      <FormError>{problem}</FormError>
      {data?.key !== key ? <Loading error={error} onRetry={reload} /> : !data.items.length ? (
        <div className={`${panel.card} ${panel.empty}`}>
          <p>{search || status ? 'Nema objava za ovaj izbor.' : 'Još nema objava.'}</p>
        </div>
      ) : (
        <ul className={styles.posts}>
          {data.items.map((post) => (
            <li key={post.id} className={panel.card}>
              <img src={coverOf(post)} alt="" loading="lazy" />
              <div>
                <p className={styles.labels}>
                  <span className={styles[stateOf(post)]}>{stateLabel(post)}</span>
                  <span style={{ background: SPORT_COLORS[post.category.slug], color: '#fff' }}>{SPORT_NAMES[post.category.slug] ?? post.category.name}</span>
                  {post.is_featured && <span>Istaknuta</span>}
                </p>
                <h2><Link to={`/admin/objave/${post.id}`}>{post.title}</Link></h2>
                <p className={styles.muted}>{[post.author ?? 'Tim Pronađi se', ...post.tags].join(' · ')}</p>
              </div>
              <div className={styles.rowActions}>
                <Link to={`/admin/objave/${post.id}`}>Uredi</Link>
                {stateOf(post) === 'published' && <Link to={`/blog/${post.slug}`}>Pogledaj</Link>}
                {user.is_admin && <button type="button" onClick={() => feature(post)}>{post.is_featured ? 'Ukloni isticanje' : 'Istakni'}</button>}
                <ConfirmButton question="Obrisati zauvek?" onConfirm={() => remove(post)}>Obriši</ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data?.key === key && data.more && <button type="button" className={panel.link} onClick={loadMore}>Prikaži još</button>}
    </Page>
  )
}
