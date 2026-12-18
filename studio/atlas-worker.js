// Reduce the offline atlas to a compact relief mesh on a worker. The original
// save can contain millions of cell overrides. Never send it to the renderer.
async function image(name) {
  const blob = await (await fetch('../Globe/' + name)).blob()
  const pic = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
  const c = new OffscreenCanvas(pic.width, pic.height)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(pic, 0, 0)
  pic.close()
  return ctx.getImageData(0, 0, c.width, c.height).data
}
async function load() {
  const [raw, bed, saved] = await Promise.all([
    fetch('../Globe/classes.rle').then((r) => r.arrayBuffer()),
    image('ground-elevation.png'),
    fetch('../api/atlas', { cache: 'no-store' })
      .then(async (r) => (r.status === 200 ? (await r.json()).terrain : null))
      .catch(() => null),
  ])
  const runs = new Uint16Array(raw),
    W = 4096,
    H = 2048
  // Retain alternate source samples on both axes, including each saved
  // override that lands on this grid. The last row is the south pole.
  const stride = 2,
    w = W / stride,
    h = w / 2,
    n = w * (h + 1)
  const meters = new Float32Array(n),
    cover = new Uint8Array(n)
  const level = saved?.seaLevel ?? -105
  const index = (cell) => {
    const x = cell % W,
      y = cell >> 12
    if (x % stride || (y % stride && y !== H - 1)) return -1
    return Math.round(y / stride) * w + x / stride
  }
  let run = 0
  for (let y = 0; y < H; y++) {
    let x = 0
    while (x < W) {
      const val = runs[run++],
        end = (val >> 2) + 1,
        kind = val & 3
      if (val === undefined || end <= x || end > W) throw Error('Unable to decode the source atlas.')
      if (y % stride === 0 || y === H - 1)
        for (let u = Math.ceil(x / stride) * stride; u < end; u += stride) {
          const cell = y * W + u,
            k = index(cell)
          const m = bed[cell * 4] * 256 + bed[cell * 4 + 1] - 32768
          const land = kind === 0 ? m >= 0 : kind !== 2
          meters[k] = land ? Math.max(m, 25) : Math.min(m, -165)
          if (kind === 3 || (!kind && y > 1780 && land)) cover[k] = 3
        }
      x = end
    }
  }
  if (saved && saved.width === W && saved.height === H) {
    for (const [cell, type] of saved.coast || []) {
      const k = index(cell)
      if (k >= 0) meters[k] = type === 1 ? Math.max(1, meters[k]) : Math.min(-106, meters[k])
    }
    for (const [cell, m] of saved.elevations || []) {
      const k = index(cell)
      if (k >= 0) meters[k] = m
    }
    for (const [cell, on] of saved.ice || []) {
      const k = index(cell)
      if (k >= 0) cover[k] = on ? 3 : 0
    }
    for (const [cell, on] of saved.forests || []) {
      const k = index(cell)
      if (k >= 0 && on) cover[k] = 4
    }
    for (const [cell, type] of saved.landTypes || []) {
      const k = index(cell)
      if (k >= 0) cover[k] = { grassland: 1, desert: 2, jungle: 4 }[type]
    }
  }
  const base = new Float32Array(n)
  for (let j = 0; j <= h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i,
        d = meters[k] - level
      base[k] =
        d > 0
          ? Math.min(14, 1.14 + Math.max(0, d) * 0.00194 + (cover[k] === 3 ? 0.9 : 0))
          : -Math.min(3.2, 0.46 - d * 0.00052)
    }
  self.postMessage({ w, h, base, native: cover, fromSave: !!saved }, [base.buffer, cover.buffer])
}
load().catch((error) => postMessage({ error: error.message }))
