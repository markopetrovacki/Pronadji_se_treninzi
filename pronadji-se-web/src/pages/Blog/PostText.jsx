import Markdown from 'react-markdown'
import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { plain } from '../../text.js'
import styles from './PostText.module.css'

/** „Zašto je progresija važna“ -> „zasto-je-progresija-vazna“, za linkove iz sadržaja */
const idOf = (text) => plain(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const textOf = (node) => node.value ?? node.children?.map(textOf).join('') ?? ''

/** Podnaslovi (## u tekstu), za sadržaj pored slike: [{ id, text }] */
export function headingsOf(body) {
  const withoutCode = body.replace(/^```[\s\S]*?^```/gm, '')
  return [...withoutCode.matchAll(/^##[ \t]+(.+?)[ \t#]*$/gm)].map(([, raw]) => {
    const text = raw.replace(/[*_`]/g, '').replace(/\[(.+?)\]\(.*?\)/g, '$1')
    return { id: idOf(text), text }
  })
}

const tags = (node) => node.children.filter((child) => child.type === 'element')

/** > **Savet trenera** na početku citata pravi okvir sa savetom; običan citat je istaknuta rečenica */
function Quote({ node, children }) {
  const [first] = tags(node)
  const advice = first && first.children[0]?.tagName === 'strong' && first.children.length === 1
  if (!advice) return <blockquote className={styles.quote}>{children}</blockquote>
  return (
    <aside className={styles.advice}>
      <span><Icon name="savet" /></span>
      <div>{children}</div>
    </aside>
  )
}

/** Pasus u kom je samo slika postaje slika sa opisom ispod */
function Paragraph({ node, children }) {
  const image = node.children.length === 1 && node.children[0].tagName === 'img' && node.children[0].properties
  if (!image?.src) return <p>{children}</p>
  return (
    <figure className={styles.figure}>
      <img src={image.src} alt={image.alt ? '' : 'Slika uz tekst'} loading="lazy" />
      {image.alt && <figcaption>{image.alt}</figcaption>}
    </figure>
  )
}

function Anchor({ href, children }) {
  // Nedozvoljena adresa (npr. javascript:) stiže prazna, pa ostaje samo tekst
  if (!href) return children
  if (/^\/(?!\/)/.test(href)) return <Link to={href}>{children}</Link>
  return <a href={href} target="_blank" rel="noopener noreferrer nofollow">{children}</a>
}

const COMPONENTS = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ node, children }) => <h2 id={idOf(textOf(node))}>{children}</h2>,
  p: Paragraph,
  blockquote: Quote,
  a: Anchor,
  img: ({ src, alt }) => src && <img src={src} alt={alt ?? ''} loading="lazy" />,
}

/** Tekst objave iz Markdown formata. HTML iz teksta se ne izvršava, pa autor ne može da ubaci skriptu. */
export default function PostText({ body }) {
  return <div className={styles.text}><Markdown components={COMPONENTS}>{body}</Markdown></div>
}
