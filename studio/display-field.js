import { stamp, newPlanet } from './geography.js'
import { revise } from './cartography.js'

// Both atlases use one display copy, including the author's terrain marks.
function loadField() {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./atlas-worker.js?edition=highlands', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }) => {
      w.terminate()
      data.error ? reject(Error(data.error)) : resolve(data)
    }
    w.onerror = (e) => {
      w.terminate()
      reject(Error(e.message))
    }
  })
}
export async function displayField() {
  const [src, save] = await Promise.all([
    loadField(),
    fetch('/api/world', { cache: 'no-store' })
      .then((r) => (r.status === 200 ? r.json() : null))
      .catch(() => null),
  ])
  const field = { ...src, values: src.base.slice(), cover: src.native.slice() }
  for (const mark of save?.planet?.marks || newPlanet().marks) if (mark.tool !== 'border') stamp(field, mark)
  revise(field)
  // The atlas is read-only. Release the restore buffers once all marks are applied.
  const { base, native, ...display } = field
  return display
}
