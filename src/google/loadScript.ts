// Google's sign-in and Picker code are loaded from Google's servers when needed,
// not bundled into our site. This adds a <script> tag once and waits for it.
const loaded = new Map<string, Promise<void>>()

export function loadScript(src: string): Promise<void> {
  let p = loaded.get(src)
  if (!p) {
    p = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = src
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => {
        loaded.delete(src)
        reject(new Error('Couldn’t load Google code. Check your internet connection.'))
      }
      document.head.appendChild(s)
    })
    loaded.set(src, p)
  }
  return p
}
