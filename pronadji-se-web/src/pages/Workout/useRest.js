import { useCallback, useEffect, useState } from 'react'

const KEY = 'pauza'

// Pauza se čuva u browseru, da osvežavanje stranice ne prekine odbrojavanje
function read(workoutId) {
  try {
    const rest = JSON.parse(localStorage.getItem(KEY))
    return rest?.workoutId === workoutId && rest.endsAt > Date.now() ? rest : null
  } catch {
    return null
  }
}

function write(rest) {
  try {
    if (rest) localStorage.setItem(KEY, JSON.stringify(rest))
    else localStorage.removeItem(KEY)
  } catch { /* privatni prozor: pauza radi, samo se ne pamti */ }
}

let audio

/** Browser dozvoljava zvuk samo ako je pripremljen klikom, pa se zove kod upisa serije. */
function prepareSound() {
  try {
    audio ??= new AudioContext()
    audio.resume()
  } catch { /* bez zvuka */ }
}

function signal() {
  navigator.vibrate?.([200, 100, 200])
  if (audio?.state !== 'running') return
  for (const delay of [0, 0.25, 0.5]) {
    const sound = audio.createOscillator()
    const volume = audio.createGain()
    sound.frequency.value = 880
    volume.gain.value = 0.2
    sound.connect(volume).connect(audio.destination)
    sound.start(audio.currentTime + delay)
    sound.stop(audio.currentTime + delay + 0.15)
  }
}

/**
 * Odmor između serija. rest: { endsAt, total, text } ili null.
 * left: preostale sekunde; add(±15) menja trajanje; stop() preskače pauzu.
 */
export function useRest(workoutId) {
  const [rest, setRest] = useState(() => read(workoutId))
  const [left, setLeft] = useState(0)

  const change = useCallback((next) => {
    write(next)
    setRest(next)
    if (next) setLeft(Math.ceil((next.endsAt - Date.now()) / 1000))
  }, [])

  useEffect(() => {
    if (!rest) return
    // Računa se od vremena završetka, pa je tačno i kad telefon uspava stranicu
    const tick = () => {
      const seconds = Math.ceil((rest.endsAt - Date.now()) / 1000)
      setLeft(Math.max(seconds, 0))
      if (seconds > 0) return
      if (seconds > -5) signal()
      change(null)
    }
    tick()
    const timer = setInterval(tick, 250)
    // Ekran ostaje upaljen dok traje pauza, da se čuje kraj
    let lock
    navigator.wakeLock?.request('screen').then(
      (value) => { if (lock === null) value.release(); else lock = value },
      () => {},
    )
    return () => {
      clearInterval(timer)
      lock?.release()
      lock = null
    }
  }, [rest, change])

  return {
    rest,
    left,
    prepare: prepareSound,
    start: (seconds, text) => change({ workoutId, endsAt: Date.now() + seconds * 1000, total: seconds, text }),
    add: (seconds) => {
      const endsAt = rest.endsAt + seconds * 1000
      change(endsAt > Date.now() ? { ...rest, endsAt, total: Math.max(rest.total, (endsAt - Date.now()) / 1000) } : null)
    },
    stop: () => change(null),
  }
}
