import { emptyState } from './kit-shared/lib/kofi'

// Counts successful saves. Everything stays in this browser (localStorage). Nothing is sent anywhere.
// The Ko-fi rules and their record live in kit-shared/lib/kofi.ts (kit PLAYBOOK 5.10).
const KEY = 'shp-usage'
const KOFI_KEY = 'kit:kofi'

export interface Usage {
  uses: number // successful saves
  files: number
  bytesSaved: number
}

const num = (v: unknown) => Number(v) || 0
const pick = (o: Record<string, unknown>): Usage => ({ uses: num(o.uses), files: num(o.files), bytesSaved: num(o.bytesSaved) })

function read(): Record<string, unknown> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

export function recordSave(files: number, bytesSaved: number): Usage {
  const u = pick(read())
  const next = { uses: u.uses + 1, files: u.files + files, bytesSaved: u.bytesSaved + Math.max(0, bytesSaved) }
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage may be blocked. The app still works without the counter.
  }
  return next
}

/**
 * Before the shared Ko-fi parts, this app kept its tip record beside the save counter. Move it once into the shared
 * record, so someone who has already donated, or was asked last week, is not asked again. Call once, before anything
 * reads the shared record.
 */
export function migrateKofi(): void {
  const old = read()
  const mine = ['shows', 'lastShownAt', 'lastClickAt', 'donated', 'activeMs', 'askedAt', 'tipped', 'tippedUntil']
  if (!mine.some((k) => k in old)) return
  try {
    if (localStorage.getItem(KOFI_KEY) === null) {
      localStorage.setItem(KOFI_KEY, JSON.stringify({
        ...emptyState(),
        shows: num(old.shows),
        lastShownAt: num(old.lastShownAt) || num(old.askedAt) || null,
        lastClickAt: num(old.lastClickAt) || null,
        donated: Boolean(old.donated ?? (old.tipped || old.tippedUntil)),
        activeMs: num(old.activeMs),
      }))
    }
    localStorage.setItem(KEY, JSON.stringify(pick(old)))
  } catch {
    // Storage may be blocked: nothing to move.
  }
}
