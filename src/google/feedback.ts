// Sends feedback to Firestore. Only signed-in people can send, and the
// security rules in firestore.rules check each entry before it is saved.
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { firestore } from './firebase'

const MAX_SIDE = 1200
// Firestore documents are limited to 1 MiB. Three of these, plus the text, fit.
const MAX_CHARS = 300_000

/** Shrinks a picture to a JPEG data URL that is small enough to store. */
export async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser couldn’t prepare the picture.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.8, 0.6, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', quality)
    if (url.length <= MAX_CHARS) return url
  }
  throw new Error('That picture is too big to send. Try a smaller screenshot.')
}

export interface FeedbackEntry {
  kind: 'fix' | 'nice'
  message: string
  images: string[]
  uid: string
  email: string | null
}

export async function submitFeedback(entry: FeedbackEntry): Promise<void> {
  await addDoc(collection(firestore(), 'feedback'), { ...entry, createdAt: serverTimestamp() })
}
