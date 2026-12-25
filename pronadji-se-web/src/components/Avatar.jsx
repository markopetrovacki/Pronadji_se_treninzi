import { useState } from 'react'
import { initialsOf } from '../trainers.js'

/** Fotografija osobe, a dok je nema inicijali. className određuje veličinu i boju. */
export default function Avatar({ name, url, className }) {
  const [broken, setBroken] = useState(false)
  return (
    <span className={className} aria-hidden="true">
      {url && !broken ? (
        <img
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
          onError={() => setBroken(true)}
        />
      ) : initialsOf(name)}
    </span>
  )
}
