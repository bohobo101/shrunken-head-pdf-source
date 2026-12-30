// Ko-fi support rules (kit PLAYBOOK section 5.10). Everything stays in this browser (localStorage). Nothing is sent anywhere.
// The card shows after the 3rd successful save OR 15 minutes of active use in total (whichever comes first), only on the
// success screen, once per visit, at least 14 days apart, at most 5 times, never for 60 days after a Ko-fi click,
// and never again after "I've already donated".
const KEY = 'shp-usage'
const SESSION_KEY = 'shp-kofi-shown-this-visit'
const DAY = 24 * 60 * 60 * 1000
const MAX_SHOWS = 5

export interface Usage {
  uses: number // successful saves
  files: number
  bytesSaved: number
  shows: number
  lastShownAt: number // ms, 0 if never
  lastClickAt: number // ms, 0 if never
  donated: boolean
  activeMs: number // total time the page has been visible and in use
}

const EMPTY: Usage = { uses: 0, files: 0, bytesSaved: 0, shows: 0, lastShownAt: 0, lastClickAt: 0, donated: false, activeMs: 0 }

export function getUsage(): Usage {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    // Older versions stored askedAt and tippedUntil. Carry the history over.
    if (saved.askedAt && !saved.lastShownAt) saved.lastShownAt = saved.askedAt
    if ((saved.tipped || saved.tippedUntil) && saved.donated === undefined) saved.donated = true
    return { ...EMPTY, ...saved }
  } catch {
    return { ...EMPTY }
  }
}

function setUsage(u: Usage) {
  try {
    localStorage.setItem(KEY, JSON.stringify(u))
  } catch {
    // Storage may be blocked. The app still works without the counter.
  }
}

export function recordSave(files: number, bytesSaved: number): Usage {
  const u = getUsage()
  const next = { ...u, uses: u.uses + 1, files: u.files + files, bytesSaved: u.bytesSaved + Math.max(0, bytesSaved) }
  setUsage(next)
  return next
}

function shownThisVisit(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

/** Pure decision, kept separate so it can be checked. */
export function shouldAsk(u: Usage, now = Date.now(), shown = shownThisVisit()): boolean {
  if (u.donated || shown || u.shows >= MAX_SHOWS) return false
  if (u.uses < 3 && u.activeMs < 15 * 60_000) return false
  if (u.lastShownAt && now - u.lastShownAt < 14 * DAY) return false
  if (u.lastClickAt && now - u.lastClickAt < 60 * DAY) return false
  return true
}

export function markAsked(): Usage {
  const next = { ...getUsage(), shows: getUsage().shows + 1, lastShownAt: Date.now() }
  setUsage(next)
  try {
    sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    // ignore
  }
  return next
}

/** Any Ko-fi click (card or footer) starts the 60-day silence. */
export function markClicked(): Usage {
  const next = { ...getUsage(), lastClickAt: Date.now() }
  setUsage(next)
  return next
}

/** "I've already donated": the card never shows again. */
export function markDonated(): Usage {
  const next = { ...getUsage(), donated: true }
  setUsage(next)
  return next
}

/** Counts active use: one tick every 5 seconds, only while the page is visible. Call once at app start. */
export function startActiveTimer(): void {
  setInterval(() => {
    if (document.visibilityState === 'visible') setUsage({ ...getUsage(), activeMs: getUsage().activeMs + 5000 })
  }, 5000)
}
