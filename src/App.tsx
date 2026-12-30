import { FeedbackForm } from './components/FeedbackForm'
import { useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import { Compressor } from './compress/compressor'
import { LEVELS, LARGE_FILE_BYTES, MAX_FILE_BYTES } from './compress/levels'
import { formatBytes, newFileName } from './format'
import { inspectPdf } from './pdf/pdfjs'
import { activeResults, initialState, newEntry, reducer, totals, ORIGINAL_PREFIX, type FileEntry } from './state'
import { AddFiles, type Added } from './components/AddFiles'
import { FilesTable } from './components/FilesTable'
import { PreviewPane } from './components/PreviewPane'
import { PreviewDialog } from './components/PreviewDialog'
import { QuickSave } from './components/QuickSave'
import { Footer } from './components/Footer'
import { ApplyAllBar } from './components/ApplyAllBar'
import { ConfirmClear } from './components/ConfirmClear'
import { Logo } from './components/Logo'
import { APP_NAME, tipUrl } from './config'
import { markClicked, recordSave, shouldAsk } from './usage'
import { SupportCard } from './components/SupportCard'
import { canChooseFolder, download, saveToFolder, type SaveWhere } from './save'
import { SaveDialog } from './components/SaveDialog'
import { AskAgain } from './components/AskAgain'
import { firebaseConfigured, googleConfigured } from './config'
import { GoogleBar } from './components/GoogleBar'
import { explainGoogleError } from './google/explainError'
import { finishSignInLinkIfNeeded, forgetToken, getDriveToken, preloadDriveAccess, signOut, watchAccount, type Account } from './google/auth'
import { DriveError, createFolder, downloadPdf, renameFile, uploadPdf } from './google/drive'
import { readOpenWith } from './google/openWith'
import { pickFolder, pickPdfs } from './google/picker'
import { Done } from './kit/Done'
import { ErrorMessage } from './kit/Message'
import { Progress } from './kit/Progress'
import { UpdateBanner } from './kit/UpdateBanner'
import AppHeader, { type MenuItem } from './kit/AppHeader'
import { canInstall, install, subscribe } from './kit/pwa'

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  // Create the compressor once (useState's "lazy initial value").
  // Its messages from the worker become reducer actions.
  const [compressor] = useState(
    () =>
      new Compressor((msg) => {
        switch (msg.type) {
          case 'progress': {
            const level = LEVELS[msg.levelIndex]
            const pageShare = msg.pageCount ? msg.page / msg.pageCount : 0
            const progress = (msg.levelIndex + pageShare) / LEVELS.length
            const text = msg.pageCount
              ? `${level.label}: page ${msg.page} of ${msg.pageCount}`
              : `${level.label}: starting…`
            dispatch({
              type: 'progress',
              id: msg.jobId,
              grayscale: msg.grayscale,
              progress,
              text,
            })
            break
          }
          case 'result':
            dispatch({
              type: 'result',
              id: msg.jobId,
              grayscale: msg.grayscale,
              level: msg.level,
              blob: new Blob([msg.pdf], { type: 'application/pdf' }),
            })
            break
          case 'done':
            dispatch({
              type: 'done',
              id: msg.jobId,
              grayscale: msg.grayscale,
              hadWarnings: msg.hadWarnings,
            })
            break
          case 'error':
            dispatch({
              type: 'error',
              id: msg.jobId,
              grayscale: msg.grayscale,
              kind: msg.kind,
              message: msg.message,
            })
            break
        }
      }),
  )

  // The files waiting for the person to choose where to save them
  const [driveJob, setDriveJob] = useState<'opening' | 'saving' | null>(null)
  const driveBusy = driveJob !== null
  const [saving, setSaving] = useState<FileEntry[] | null>(null)
  // Which compression setting each file was last saved at: "level|greyscale".
  // Used to show "Saved" and to warn before saving the same thing twice.
  const [savedKeys, setSavedKeys] = useState<Record<string, string>>({})
  // Files the person asked to save again, waiting for a yes or no
  const [askAgain, setAskAgain] = useState<FileEntry[] | null>(null)
  // The green "Saved" message
  const [savedNote, setSavedNote] = useState<string[] | null>(null)
  const [localBusy, setLocalBusy] = useState(false)
  // Ko-fi card on the success screen only (rules in usage.ts)
  const [askTip, setAskTip] = useState(false)
  const saveBusy = driveBusy || localBusy || !!saving || !!askAgain

  function markSaved(list: FileEntry[]) {
    setSavedKeys((k) => {
      const next = { ...k }
      for (const f of list) next[f.id] = keyOf(f)
      return next
    })
  }
  const keyOf = (f: FileEntry) => `${f.chosen}|${f.grayscale}`
  // Start saving: warn first if any of these were already saved at these settings.
  function startSave(list: FileEntry[]) {
    if (saveBusy) return
    const twice = list.filter((f) => savedKeys[f.id] === keyOf(f))
    if (twice.length) setAskAgain(list)
    else setSaving(list)
  }
  // Whether the preview pop-up is open
  const [previewOpen, setPreviewOpen] = useState(false)

  async function save(where: SaveWhere, folderName: string) {
    const list = saving ?? []
    setSaving(null)
    const fromDrive = list.filter((f) => f.drive)
    const local = list.filter((f) => !f.drive)
    const parts: string[] = []
    setLocalBusy(true)
    if (fromDrive.length) parts.push(...(await saveToDrive(fromDrive, where, folderName)))
    if (local.length) {
      if (!canChooseFolder) {
        // Several downloads at once can be blocked, so space them out.
        local.forEach((f, i) => setTimeout(() => download(f), i * 400))
        markSaved(local)
        if (state.markOriginals)
          parts.push('Your browser can’t rename files on your computer, so those originals keep their names.')
        parts.push(
          local.length === 1
            ? `Done! ${newFileName(local[0].file.name)} is in your Downloads folder.`
            : `Done! ${local.length} files are in your Downloads folder.`,
        )
      } else {
        try {
          const r = await saveToFolder(local, where, folderName, state.markOriginals)
          markSaved(local)
          dispatch({ type: 'renamed', ids: r.renamed })
          parts.push(`Done! Saved ${r.saved} file${r.saved === 1 ? '' : 's'} in the folder "${r.folder}".`)
          if (r.renamed.length)
            parts.push(`Renamed ${r.renamed.length} original${r.renamed.length === 1 ? '' : 's'} to start with ${ORIGINAL_PREFIX}.`)
          if (r.notRenamed.length)
            parts.push(`Couldn’t rename: ${r.notRenamed.join(', ')}. Pick the folder the original is in, or rename ${r.notRenamed.length === 1 ? 'it' : 'them'} yourself.`)
          if (r.notBeside.length)
            parts.push(
              `Note: ${r.notBeside.join(', ')} ${r.notBeside.length === 1 ? 'was' : 'were'} not in that folder, so the new file isn’t next to the original.`,
            )
        } catch (err) {
          if ((err as Error).name !== 'AbortError') parts.push(`Saving didn’t work: ${(err as Error).message}`)
        }
      }
    }
    setLocalBusy(false)
    if (parts.some((p) => p.startsWith('Done!'))) {
      const sum = totals(list)
      const saved = sum.original - sum.after
      const u = recordSave(list.length, saved)
      setAskTip(shouldAsk(u))
    }
    if (parts.length) {
      setNotice(null)
      setSavedNote(parts)
      setAnnouncement(parts.join(' '))
    }
  }

  async function addFiles(added: Added[]) {
    const list = added.map((a) => a.file)
    const pdfs = added.filter(({ file: f }) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
    const skipped = list.length - pdfs.length
    setNotice(
      skipped ? `${skipped} file${skipped > 1 ? 's were' : ' was'} skipped because only PDFs can be compressed.` : null,
    )
    addEntries(pdfs.map((a) => newEntry(a.file, { handle: a.handle })))
  }

  function addEntries(entries: FileEntry[]) {
    if (entries.length) dispatch({ type: 'add', entries })
    for (const entry of entries) void checkAndQueue(entry)
  }

  // --- Google Drive ---
  // undefined = still checking, null = signed out.
  const [account, setAccount] = useState<Account | null | undefined>(firebaseConfigured ? undefined : null)
  // Files chosen in Drive with "Open with". They need Google's permission for the
  // file, but not an account with this app, so that sign-in is never asked for here.
  const [openWith] = useState(() => (googleConfigured ? readOpenWith() : { ids: [], userId: null }))
  const [openIds, setOpenIds] = useState<string[]>(openWith.ids)
  const [fromDriveMenu, setFromDriveMenu] = useState(openWith.ids.length > 0)
  // The Google account to use for Drive: the one Drive opened us from, or the signed-in one.
  const driveHint = (fromDriveMenu && openWith.userId) || account?.email
  useEffect(() => {
    if (openWith.ids.length) preloadDriveAccess()
  }, [openWith])
  // The Feedback page is the address #feedback. It is only offered when feedback is set up.
  const [feedbackHash, setFeedbackHash] = useState(() => window.location.hash === '#feedback')
  useEffect(() => {
    const check = () => { setFeedbackHash(window.location.hash === '#feedback'); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])
  const onFeedbackPage = feedbackHash && firebaseConfigured
  // The feedback page links to #sign-in. Only then does someone who came from Drive see the sign-in form.
  const [wantsSignIn, setWantsSignIn] = useState(false)
  useEffect(() => {
    const check = () => { if (window.location.hash === '#sign-in') setWantsSignIn(true) }
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])
  useEffect(() => {
    if (!firebaseConfigured) return undefined
    finishSignInLinkIfNeeded().catch(googleError)
    return watchAccount(setAccount)
  }, [])

  function googleError(e: unknown) {
    console.error('Google error:', e)
    const msg = explainGoogleError(e)
    setNotice(msg)
    setAnnouncement(msg)
  }

  async function loadFromDrive(ids: string[] | null) {
    setDriveJob('opening')
    try {
      // The token and Picker must be requested straight from the click.
      const token = await getDriveToken(driveHint)
      const chosen = ids ? ids.map((id) => ({ id, name: id })) : await pickPdfs(token)
      if (!chosen.length) return
      setNotice(null)
      const entries: FileEntry[] = []
      const failed: string[] = []
      for (const item of chosen) {
        try {
          const d = await downloadPdf(token, item.id)
          entries.push(newEntry(d.file, { drive: { id: d.id, parentId: d.parentId } }))
        } catch (e) {
          if (e instanceof DriveError && e.kind === 'auth') forgetToken()
          failed.push(item.id)
          googleError(e)
        }
      }
      addEntries(entries)
      // Keep any file that didn't open, so the person can try again.
      if (ids) setOpenIds(failed)
      if (ids && !failed.length) {
        window.history.replaceState(null, '', window.location.pathname)
      }
    } catch (e) {
      googleError(e)
    } finally {
      setDriveJob(null)
    }
  }

  // Saves files that came from Google Drive, following the same two choices as
  // saving on this computer:
  //  "beside"     -> the original's folder, name + _compressed
  //  "new-folder" -> a new folder inside a folder the person picks, names kept
  // Then, if ticked, each original is renamed with ToBeDeleted_ at the start.
  // With the drive.file permission the app can only write to folders (and
  // rename files) that the person showed it through the Picker. So if Drive
  // says no to the original's folder, we ask for a folder once and carry on.
  // True while a Drive save is running, so a second click can't start another.
  const driveSaving = useRef(false)

  async function saveToDrive(list: FileEntry[], where: SaveWhere, folderName: string): Promise<string[]> {
    if (driveSaving.current) return ['A save to Google Drive™ is already running. Please wait for it to finish.']
    driveSaving.current = true
    const ready = list.filter((e) => e.drive && e.chosen && activeResults(e)[e.chosen])
    const messages: string[] = []
    if (!ready.length) return messages
    setDriveJob('saving')
    try {
      let token = await getDriveToken(driveHint)
      let target: { id: string; name: string } | null = null
      if (where === 'new-folder') {
        const parent = await pickFolder(token)
        if (!parent) return ['Not saved: no folder was chosen.']
        token = await getDriveToken(driveHint)
        const id = await createFolder(token, folderName, parent.id)
        target = { id, name: `${parent.name}/${folderName}` }
      }
      let fallback: { id: string; name: string } | null = null
      let saved = 0
      const savedNames: string[] = []
      let renamed = 0
      const notRenamed: string[] = []
      for (const entry of ready) {
        const blob = activeResults(entry)[entry.chosen!]!
        const name = where === 'beside' ? newFileName(entry.file.name) : entry.file.name
        const parentId = target?.id ?? fallback?.id ?? entry.drive!.parentId
        try {
          try {
            await uploadPdf(token, blob, name, parentId)
          } catch (e) {
            if (!(e instanceof DriveError)) throw e
            if (e.kind === 'folder') {
              fallback = await pickFolder(token)
              if (!fallback) throw new DriveError('other', 'No folder was chosen.')
              token = await getDriveToken(driveHint)
              await uploadPdf(token, blob, name, fallback.id)
            } else if (e.kind === 'auth') {
              token = await getDriveToken(driveHint)
              await uploadPdf(token, blob, name, parentId)
            } else throw e
          }
          saved++
          markSaved([entry])
          savedNames.push(name)
        } catch (e) {
          messages.push(`${entry.file.name} wasn’t saved. ${e instanceof Error ? e.message : ''}`)
          continue
        }
        if (state.markOriginals && !entry.file.name.startsWith(ORIGINAL_PREFIX)) {
          try {
            await renameFile(token, entry.drive!.id, ORIGINAL_PREFIX + entry.file.name)
            renamed++
          } catch {
            notRenamed.push(entry.file.name)
          }
        }
      }
      const place = target
        ? `the folder "${target.name}"`
        : fallback
          ? `the folder "${fallback.name}"`
          : 'the same folder as the originals'
      if (saved)
        messages.unshift(
          saved === 1
            ? `Done! Saved to Google Drive™ as ${savedNames[0]} in ${place}.`
            : `Done! Saved ${saved} files to Google Drive™ in ${place}.`,
        )
      if (renamed) messages.push(`Added ${ORIGINAL_PREFIX} to the start of ${renamed} original${renamed === 1 ? '' : 's'}.`)
      if (notRenamed.length)
        messages.push(
          `Google Drive™ wouldn’t let this app rename ${notRenamed.join(', ')}. You can rename ${notRenamed.length === 1 ? 'it' : 'them'} in Drive.`,
        )
    } catch (e) {
      messages.push(explainGoogleError(e))
    } finally {
      driveSaving.current = false
      setDriveJob(null)
    }
    return messages
  }

  async function checkAndQueue(entry: FileEntry) {
    if (entry.file.size > MAX_FILE_BYTES) {
      dispatch({
        type: 'error',
        id: entry.id,
        grayscale: false,
        kind: 'too-large',
        message: `This file is ${formatBytes(entry.file.size)}. Files over ${formatBytes(MAX_FILE_BYTES)} are too large to compress in your browser.`,
      })
      return
    }
    const check = await inspectPdf(entry.file)
    if (!check.ok) {
      dispatch({
        type: 'error',
        id: entry.id,
        grayscale: false,
        kind: check.kind,
        message: check.message,
      })
      return
    }
    dispatch({ type: 'checked', id: entry.id, pageCount: check.pageCount })
    compressor.add(entry.id, entry.file)
  }

  // Ticking "Convert to greyscale" shows greyscale results. The first time, they
  // have to be made, so we also queue a job. (State updates are asynchronous,
  // so we decide whether to queue from the entry as it is right now.)
  function setGrayscale(id: string, on: boolean) {
    const entry = state.files.find((f) => f.id === id)
    if (!entry) return
    if (on && entry.status === 'done' && entry.greyStatus === 'idle') queueGrey(entry)
    dispatch({ type: 'setGrayscale', id, on })
  }

  // Each file's greyscale job is queued once. (Greyscale is on by default, so files also
  // get queued by the effect below as soon as they finish their colour versions.)
  const greyQueued = useRef(new Set<string>())
  function queueGrey(f: FileEntry) {
    if (greyQueued.current.has(f.id)) return
    greyQueued.current.add(f.id)
    compressor.add(f.id, f.file, true)
  }
  useEffect(() => {
    for (const f of state.files) {
      if (f.status === 'done' && f.greyStatus === 'compressing') queueGrey(f)
      else if (f.greyStatus !== 'compressing') greyQueued.current.delete(f.id)
    }
  }, [state.files])

  function setGrayscaleAll(on: boolean) {
    if (on) {
      for (const f of state.files) {
        if (f.status === 'done' && f.greyStatus === 'idle') queueGrey(f)
      }
    }
    dispatch({ type: 'setGrayscaleAll', on })
  }

  function clearAll() {
    for (const f of state.files) compressor.cancel(f.id)
    dispatch({ type: 'clear' })
    setConfirmClear(false)
    setNotice(null)
    setAnnouncement('All files cleared.')
    // The dialog closes and the Clear button disappears, so put focus somewhere useful.
    setTimeout(() => document.querySelector<HTMLButtonElement>('.dropzone button')?.focus(), 0)
  }

  function removeFile(id: string) {
    compressor.cancel(id)
    dispatch({ type: 'remove', id })
  }

  // Tell screen-reader users when a file starts, finishes or fails, without
  // reading out every page update. aria-live regions are read aloud on change.
  const [announcement, setAnnouncement] = useState('')
  const lastStatus = useRef(new Map<string, string>())
  useEffect(() => {
    const said: string[] = []
    for (const f of state.files) {
      const key = `${f.status}|${f.grayscale}|${f.greyStatus}`
      const before = lastStatus.current.get(f.id)
      if (before !== key) {
        if (f.status === 'compressing') said.push(`Compressing ${f.file.name}.`)
        if (f.status === 'done' && !f.chosen && !f.grayscale) said.push(`${f.file.name} can't be made any smaller.`)
        else if (f.status === 'done') said.push(`${f.file.name} is ready.`)
        if (f.status === 'error') said.push(`${f.file.name} couldn’t be compressed. ${f.error?.message ?? ''}`)
        if (f.status === 'done' && f.grayscale && f.greyStatus === 'compressing')
          said.push(`Making greyscale versions of ${f.file.name}.`)
        if (f.status === 'done' && f.grayscale && f.greyStatus === 'done')
          said.push(`Greyscale versions of ${f.file.name} are ready.`)
        if (f.greyError) said.push(`Greyscale failed for ${f.file.name}. ${f.greyError}`)
      }
      lastStatus.current.set(f.id, key)
    }
    if (said.length) setAnnouncement(said.join(' '))
  }, [state.files])

  // Stop the browser opening a PDF if it's dropped outside the drop zone.
  useEffect(() => {
    const block = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', block)
    window.addEventListener('drop', block)
    return () => {
      window.removeEventListener('dragover', block)
      window.removeEventListener('drop', block)
    }
  }, [])

  const finished = state.files.filter((f) => f.status === 'done')
  // Files still being checked, sized or compressed, and files that have finished (or failed)
  const busyCount = state.files.filter((f) => f.status === 'checking' || f.status === 'waiting' || f.status === 'compressing').length
  const finishedCount = state.files.filter((f) => f.status === 'done' || f.status === 'error').length
  const preview = state.files.find((f) => f.id === state.previewId) ?? null
  const hasLarge = state.files.some(
    (f) => f.file.size > LARGE_FILE_BYTES && f.status !== 'done' && f.status !== 'error',
  )

  // The tab title says what is happening, which helps people using screen readers or many tabs.
  useEffect(() => {
    const n = state.files.length
    const prefix = notice ? 'Problem: ' : ''
    document.title = `${prefix}${n ? `${n} PDF${n === 1 ? '' : 's'} added` : 'Make PDFs smaller'}: ${APP_NAME}`
  }, [state.files.length, notice])

  const canInst = useSyncExternalStore(subscribe, canInstall, () => false)
  const menuItems: MenuItem[] = [
    ...(firebaseConfigured ? [{ label: 'Feedback', icon: 'feedback', href: '#feedback' } as MenuItem] : []),
    ...(canInst ? [{ label: 'Install app', icon: 'install', onClick: () => void install() } as MenuItem] : []),
    { label: 'Privacy', icon: 'lock', href: '/privacy/' },
    { label: 'Terms', icon: 'doc', href: '/terms/' },
  ]

  const googleBar = firebaseConfigured && (
    <GoogleBar
      driveEnabled={googleConfigured}
      account={account}
      busy={driveBusy}
      openWithCount={openIds.length}
      onError={googleError}
      fromDriveMenu={fromDriveMenu}
      showSignIn={wantsSignIn}
      onSignOut={() => {
        setFromDriveMenu(false)
        void signOut()
      }}
      onAddFromDrive={() => void loadFromDrive(null)}
      onOpenWith={() => void loadFromDrive(openIds)}
    />
  )

  if (onFeedbackPage) {
    return (
      <>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <AppHeader appName={APP_NAME} logoSrc="/favicon.svg" menuItems={menuItems} tip={{ href: tipUrl('menu'), onClick: markClicked }} />
        <div className="app">
          <main id="main" tabIndex={-1}>
            <p><a href="#">Back to {APP_NAME}</a></p>
            <h1>Feedback</h1>
            <FeedbackForm account={account} />
          </main>
          <Footer feedback={firebaseConfigured} />
        </div>
      </>
    )
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <AppHeader appName={APP_NAME} logoSrc="/favicon.svg" menuItems={menuItems} tip={{ href: tipUrl('menu'), onClick: markClicked }} />
    <div className="app">
      <section className="header" aria-label="About this app">
        <Logo />
        <div>
          <h1>{APP_NAME}</h1>
          <p className="tagline">
            Make your PDFs smaller. They’re compressed on your own device, so we never see your files.
          </p>
          <div className="header-tip-row">
                <a className="header-tip" href={tipUrl('pill')} target="_blank" rel="noopener" onClick={markClicked}>
          <span aria-hidden="true">☕</span>
          <span className="header-tip-full">Free with no ads, in this economy!? </span>
          <span>Treat Becks to a cup of tea</span>
          <span aria-hidden="true">↗</span><span className="visually-hidden"> (opens in a new tab)</span>
        </a>
          </div>
        </div>
      </section>

      <UpdateBanner appName={APP_NAME} />

      <main id="main">
        {/* Files chosen in Drive come first, because that's what the person came to do. */}
        {openIds.length > 0 && googleBar}
        <AddFiles onFiles={addFiles} compact={state.files.length > 0} />
        {openIds.length === 0 && googleBar}
        {notice && <ErrorMessage>{notice}</ErrorMessage>}
        {state.files.length === 0 && (
          <section className="how" aria-labelledby="how-heading">
            <h2 id="how-heading">How it works</h2>
            <ol>
              <li>Add your PDFs.</li>
              <li>Compare the file size at each compression level and choose the one you want. PDFs are converted to greyscale by default to save more space, but you can turn this off.</li>
              <li>Save the smaller copies. Your original PDFs are kept.</li>
            </ol>
          </section>
        )}
        {hasLarge && (
          <p className="notice">Large files can take a few minutes. You can keep using the page while they compress.</p>
        )}

        {state.files.length > 0 && (
          <section className="files" aria-labelledby="reduce-heading">
            {/* One calm box: the heading and the settings for all files */}
            <div className={finished.length > 0 ? 'settings' : 'settings bare'}>
              <h2 id="reduce-heading">Reduce file size</h2>
              {finished.length > 0 && (
                <ApplyAllBar
                  oneFile={state.files.length === 1}
                  onReset={() => dispatch({ type: 'resetDefaults' })}
                  onClear={() => setConfirmClear(true)}
                />
              )}
            </div>

            {busyCount > 0 && (
              <div className="working-status" role="status" aria-live="polite">
                <p>
                  <strong>Working on {Math.min(finishedCount + 1, state.files.length)} of {state.files.length}</strong>
                  {' '}
                  {state.files.length === 1 ? 'file' : 'files'}. Please wait, this can take a few minutes.
                </p>
                <progress
                  value={finishedCount}
                  max={state.files.length}
                  aria-label="Files finished so far"
                />
              </div>
            )}

            <QuickSave
              files={state.files}
              greyDefault={state.greyDefault}
              markOriginals={state.markOriginals}
              onMarkOriginals={(on) => dispatch({ type: 'setMarkOriginals', on })}
              onSave={startSave}
            />

            <FilesTable
              files={state.files}
              previewId={previewOpen ? state.previewId : null}
              onLevelAll={(level) => dispatch({ type: 'chooseAll', level })}
              onGrayscaleAll={setGrayscaleAll}
              onChoose={(id, level) => dispatch({ type: 'choose', id, level })}
              onGrayscale={setGrayscale}
              onPreview={(id) => {
                dispatch({ type: 'preview', id })
                setPreviewOpen(true)
              }}
              onRemove={removeFile}
              onDownload={startSave}
              savedKeys={savedKeys}
              saveBusy={saveBusy}
            />
          </section>
        )}

        {driveBusy && <Progress detail={driveJob === 'opening' ? 'Busy opening your files from Google Drive™.' : 'Busy saving your files to Google Drive™.'} />}

        {savedNote && !savedNote.some((p) => p.startsWith('Done!')) && (
          <div className="saved-failed">
            <ErrorMessage>{savedNote.join(' ')}</ErrorMessage>
            <button type="button" className="secondary" onClick={() => setSavedNote(null)}>
              Close this message
            </button>
          </div>
        )}

        {savedNote && savedNote.some((p) => p.startsWith('Done!')) && (
          <div className="saved-note">
            {/* The Done card is the status message. Anything else that happened follows it. */}
            <Done label={savedNote.find((p) => p.startsWith('Done!'))!.replace(/\.$/, '')} />
            {savedNote.filter((p) => !p.startsWith('Done!')).map((p) => (
              <p key={p}>{p}</p>
            ))}
            {askTip && <SupportCard onDone={() => setAskTip(false)} />}
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setSavedNote(null)
                setAskTip(false)
              }}
            >
              Close this message
            </button>
          </div>
        )}

        <PreviewDialog open={previewOpen && !!preview} onClose={() => setPreviewOpen(false)}>
          {preview && (
            <PreviewPane
              key={preview.id}
              entry={preview}
              level={state.previewLevel}
              onLevel={(level) => dispatch({ type: 'preview', id: preview.id, level })}
              onChoose={(level) => {
                dispatch({ type: 'choose', id: preview.id, level })
              }}
              onGrayscale={(on) => setGrayscale(preview.id, on)}
              canChoose
            />
          )}
        </PreviewDialog>
      </main>

      <div className="visually-hidden" aria-live="polite" role="status">
        {announcement}
      </div>

      <AskAgain
        entries={askAgain}
        savedKeys={savedKeys}
        keyOf={keyOf}
        onCancel={() => setAskAgain(null)}
        onConfirm={() => {
          const list = askAgain
          setAskAgain(null)
          setSaving(list)
        }}
      />

      <SaveDialog entries={saving} markOriginals={state.markOriginals} onCancel={() => setSaving(null)} onSave={save} />

      <ConfirmClear open={confirmClear} onCancel={() => setConfirmClear(false)} onConfirm={clearAll} />

      <Footer feedback={firebaseConfigured} />
    </div>
    </>
  )
}
