import { left, right, top, bottom, longitude, latitude } from './projection.js'
import { territory } from './realms.js'
import { noise, clamp, mix, smooth, random } from './land.js'

// Ground pigments and a dilute wash of the house colour. The ridges,
// frozen ground, rivers and survey boundaries all come from the globe.
const houses = [
  [232, 166, 66],
  [104, 181, 160],
  [80, 150, 194],
  [153, 176, 203],
  [193, 143, 128],
  [216, 119, 86],
  [235, 165, 102],
  [157, 159, 184],
  [149, 183, 99],
  [195, 138, 122],
  [144, 182, 156],
]
const ground = [
  [173, 177, 114],
  [206, 184, 114],
  [241, 203, 126],
  [216, 230, 221],
  [94, 137, 88],
  [157, 169, 123],
  [116, 151, 108],
  [205, 180, 112],
  [207, 189, 129],
  [176, 174, 144],
  [127, 159, 95],
  [148, 166, 101],
]
function distance(a, w, h) {
  for (const d of [1, -1]) {
    for (let i = d > 0 ? 0 : a.length - 1; i >= 0 && i < a.length; i += d) {
      if (a[i] === 0) continue
      const x = i % w,
        k = i - w * d,
        up = k >= 0 && k < a.length
      let v = a[i]
      if (up) v = Math.min(v, a[k] + 1)
      if (x > 0 && x < w - 1) {
        v = Math.min(v, a[i - d] + 1)
        if (up) v = Math.min(v, a[k - 1] + 1.414, a[k + 1] + 1.414)
      }
      a[i] = v
    }
  }
  return a
}
export function surveyTerrain(f) {
  const w = right - left,
    h = bottom - top,
    n = w * h
  const at = (x, y) => (Math.floor(y) - top) * w + Math.floor(x) - left
  const elev = new Float32Array(n),
    channel = new Float32Array(n),
    lakes = new Uint8Array(n),
    biome = new Uint8Array(n),
    owner = new Int8Array(n)
  const coast = new Float32Array(n).fill(1000),
    border = new Float32Array(n).fill(1000)
  // All points in a column share one latitude, including the corners.
  const rows = Float64Array.from({ length: w }, (_, i) => ((90 - latitude(i + left + 0.5)) * f.h) / 180)
  const own = Int8Array.from(f.values, (v, i) =>
    v <= 0 || f.cover[i] === 3
      ? -1
      : territory(((i % f.w) * 360) / f.w - 180, 90 - (Math.floor(i / f.w) * 180) / f.h),
  )
  for (let j = 0; j < h; j++) {
    const u = ((longitude(top + j + 0.5) + 180) * f.w) / 360
    for (let i = 0; i < w; i++) {
      const n = j * w + i
      const a = rows[i] + 0.23 * noise(i * 0.19, j * 0.22) + 0.078 * noise(i * 0.64, j * 0.59)
      const b = u + 0.14 * noise(i * 0.25 + 4, j * 0.21) + 0.058 * noise(i * 0.7, j * 0.66)
      const x = Math.floor(b),
        y = Math.floor(a),
        t = b - x,
        m = a - y
      const k = y * f.w + ((x + f.w) % f.w),
        l = y * f.w + ((x + 1 + f.w) % f.w)
      const bilinear = (arr) => mix(mix(arr[k], arr[l], t), mix(arr[k + f.w], arr[l + f.w], t), m)
      const v = (elev[n] = bilinear(f.values))
      const cell = (m < 0.5 ? 0 : f.w) + (t < 0.5 ? k : l)
      lakes[n] = f.lakes[cell]
      biome[n] = f.cover[cell]
      channel[n] = bilinear(f.river)
      owner[n] = own[cell]
      if (v > 0 && f.values[cell] <= 0) {
        const best = [k, l, k + f.w, l + f.w].reduce((a, b) => (f.values[b] > f.values[a] ? b : a))
        biome[n] = f.cover[best]
        owner[n] = own[best]
      }
      for (const q of [i ? n - 1 : -1, j ? n - w : -1]) {
        if (q < 0 || !elev[q]) continue
        if (v > 0 !== elev[q] > 0) coast[q] = coast[n] = 0
        if (v > 0 && elev[q] > 0 && owner[q] !== owner[n]) border[q] = border[n] = 0
      }
    }
  }
  distance(coast, w, h)
  distance(border, w, h)
  const rand = random(99181),
    paint = document.createElement('canvas')
  paint.width = w
  paint.height = h
  const brush = paint.getContext('2d'),
    texture = brush.createImageData(w, h),
    pixels = texture.data
  for (let i = 0; i < n; i++) {
    const x = i % w,
      y = Math.floor(i / w),
      v = elev[i],
      c = biome[i],
      d = coast[i],
      edge = border[i]
    const patch = noise(x * 0.017, y * 0.017),
      paper = noise(x * 0.094, y * 0.08),
      fine = rand() - 0.5
    let r, g, b
    if (v <= 0) {
      const shallows = Math.exp(-d * 0.025),
        swash = noise(x * 0.035, y * 0.12)
      const ring = Math.min(Math.abs(d - 4.5), Math.abs(d - 9.8), Math.abs(d - 16), Math.abs(d - 24))
      const engraving = (1 - smooth(0.03, 0.93, ring + swash * 0.45)) * Math.max(0, 1 - d * 0.029)
      const glow = patch * 4 + paper * 3 + fine * 10 + swash * 3 + engraving * 72
      const surf = 1 - smooth(0.1, 2.4, d)
      r = 21 + 14 * shallows + glow + surf * 171
      g = 59 + 61 * shallows + glow + surf * 93
      b = 76 + 58 * shallows + glow + surf * 29
      if (lakes[i]) {
        // Clearer blue washes distinguish inland water from the deep sea.
        r += 5
        g += 28
        b += 41
      }
    } else {
      const a = ground[c],
        ink = houses[owner[i]] || a
      const l = elev[i - 1] ?? v,
        t = elev[i - w] ?? v
      const fall = clamp((elev[i + 1] || v) + (elev[i + w] || v) - l - t, -1.35, 1.35)
      let shade = fall * 17 + patch * 11 + paper * 7 + fine * 18
      if (c === 3) {
        // A blue lip and fine, broken contours follow the actual shelf,
        // over sea and land alike. Leave the interiors pale for the ink.
        const margin = Math.min(d, edge)
        const flow = noise(x * 0.04 + 0.26 * patch, y * 0.038)
        const crack = 1 - smooth(0, 0.055, Math.abs(flow))
        const rim = 1 - smooth(1, 21, margin + 6 * flow)
        const vein = Math.abs(margin - 8 + flow * 4 + paper)
        const glint = 1 - smooth(0, 1.3, vein)
        shade = shade * 0.7 - 22 * crack + 21 * glint
        r = 205 + shade - 53 * rim
        g = 226 + shade * 0.85 - 26 * rim
        b = 229 + shade * 0.66 - 13 * rim
      } else {
        const tint = 0.41 + 0.28 * (1 - smooth(0, 17, edge)) + 0.08 * patch
        r = mix(a[0], ink[0], tint) + shade
        g = mix(a[1], ink[1], tint) + shade
        b = mix(a[2], ink[2], tint) + shade
        const river = smooth(0.41, 0.78, channel[i])
        r = mix(r, 31, river)
        g = mix(g, 98, river)
        b = mix(b, 122, river)
      }
      // Fine double strokes trace both coastlines and inland frontiers.
      if (edge < 4.2) {
        const a = edge < 0.6 ? 0.88 : edge < 1.6 ? 0.58 : 0.19
        const col = edge < 0.6 ? [72, 48, 36] : [255, 226, 151]
        r = mix(r, col[0], a)
        g = mix(g, col[1], a)
        b = mix(b, col[2], a)
      }
      if (d < 3.2) {
        const a = d < 0.6 ? 0.94 : d < 1.8 ? 0.76 : 0.36
        r = mix(r, d < 0.6 ? 48 : 255, a)
        g = mix(g, d < 0.6 ? 53 : 231, a)
        b = mix(b, d < 0.6 ? 47 : 166, a)
      }
    }
    const p = i * 4
    pixels[p] = r
    pixels[p + 1] = g
    pixels[p + 2] = b
    pixels[p + 3] = 255
  }
  brush.putImageData(texture, 0, 0)
  return { paint, at, elev, channel, biome, owner, coast, border }
}
