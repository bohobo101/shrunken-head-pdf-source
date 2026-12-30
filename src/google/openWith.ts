// "Open with": in Drive, right-click a PDF > Open with > Shrunken Head PDF.
// Drive then opens our site with a "state" value in the address, such as
// ?state={"ids":["abc"],"action":"open","userId":"123"}. We read the file ids from
// it, and the id of the Google account the person is using in Drive, so Google
// doesn't have to ask which account to use.
export interface OpenWith {
  ids: string[]
  userId: string | null
}

export function readOpenWith(search: string = window.location.search): OpenWith {
  const none: OpenWith = { ids: [], userId: null }
  const raw = new URLSearchParams(search).get('state')
  if (!raw) return none
  try {
    const s = JSON.parse(raw) as { action?: string; ids?: unknown; userId?: unknown }
    if (s.action !== 'open' || !Array.isArray(s.ids)) return none
    const ids = s.ids.filter((i): i is string => typeof i === 'string' && /^[\w-]{10,}$/.test(i)).slice(0, 50)
    if (!ids.length) return none
    return { ids, userId: typeof s.userId === 'string' && /^\d+$/.test(s.userId) ? s.userId : null }
  } catch {
    return none
  }
}
