// Progress photos live in IndexedDB on this phone only (too big for localStorage,
// and private — they are never uploaded or included in cloud backup).
const DB = 'athlete12-photos'
const STORE = 'photos'

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx(mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const result = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(result?.result ?? result)
    t.onerror = () => reject(t.error)
  })
}

// Each photo is labelled with its owner's email, so several people can use
// one phone: you only see your own photos, and they're still here after you
// log out and back in. Photos from before accounts belong to whoever opens them first.
export const listPhotos = async (owner) => {
  const all = (await tx('readonly', (s) => s.getAll())) || []
  const mine = []
  for (const p of all) {
    if (!p.owner && owner) { p.owner = owner; await tx('readwrite', (s) => s.put(p)) }
    if (!owner || p.owner === owner) mine.push(p)
  }
  return mine.sort((a, b) => new Date(a.at) - new Date(b.at))
}
export const savePhoto = (photo) => tx('readwrite', (s) => s.put(photo))
export const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id))

// Shrink to max 1080 px on the long side, JPEG ~0.82 — keeps storage small
export async function shrinkImage(file, max = 1080) {
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.82))
}
