import { useState } from 'react'
import { Link } from 'react-router'
import { getPosts } from '../../blogApi.js'
import { SearchField } from '../../components/filters.jsx'
import Icon from '../../components/Icon.jsx'
import PostCard, { PostGrid } from '../../components/PostCard.jsx'
import { BLOG_READY } from '../../navigation.js'
import { SPORT_TAGS } from '../../posts.js'
import { query } from '../../request.js'
import { useLoad } from '../../useLoad.js'
import Block from './Block.jsx'
import Chips from './Chips.jsx'
import styles from './SportNews.module.css'

/** Novosti na stranici sporta. Dok blog nije spreman, samo najava. */
export default function SportNews({ sport }) {
  if (BLOG_READY) return <News sport={sport} />
  return (
    <Block id="novosti" title="Novosti i objave" text="Tekstovi, saveti i vesti za ovaj sport.">
      <p className={styles.soon}><strong>Uskoro</strong>Prve objave su u pripremi.</p>
    </Block>
  )
}

/** Najnovije objave jednog sporta, sa temama i pretragom. */
function News({ sport }) {
  const [tag, setTag] = useState('')
  const [search, setSearch] = useState('')
  const { data, error, reload } = useLoad(
    () => getPosts({ category: sport, tag, search, limit: 6 }),
    `${sport} ${tag} ${search}`,
  )
  return (
    <Block
      id="novosti"
      title="Novosti i objave"
      text="Tekstovi, saveti i vesti za ovaj sport."
      side={<div className={styles.search}><SearchField label="Pretraži objave" placeholder="Pretraži objave..." value={search} onChange={setSearch} /></div>}
    >
      <Chips label="Tema" options={SPORT_TAGS[sport]} value={tag} onChange={setTag} />
      {error && (
        <p className={styles.empty} role="alert">
          {error} <button type="button" onClick={reload}>Pokušaj ponovo</button>
        </p>
      )}
      {!error && data?.items.length === 0 && (
        <p className={styles.empty} role="status">{tag || search ? 'Nema objava za ovaj izbor.' : 'Prve objave uskoro stižu.'}</p>
      )}
      {!error && <PostGrid>{data?.items.map((post) => <PostCard key={post.id} post={post} />)}</PostGrid>}
      {data?.total > 0 && (
        <p className={styles.all}>
          <Link to={`/blog${query({ sport, tema: tag, search })}`} className="button button-coral">
            Prikaži sve objave <Icon name="strelica-desno-bela" />
          </Link>
        </p>
      )}
    </Block>
  )
}
