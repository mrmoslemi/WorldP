import * as T from './vendor/three.module.min.js'

export const TAU = Math.PI * 2
export const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(h, v))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export function random(seed = 37) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const rand = random(889),
  grid = Float32Array.from({ length: 65536 }, () => rand() * 2 - 1)
export function noise(x, z) {
  const u = Math.floor(x),
    v = Math.floor(z),
    s = smooth(0, 1, x - u),
    t = smooth(0, 1, z - v)
  const a = u & 255,
    b = (u + 1) & 255,
    c = (v & 255) << 8,
    d = ((v + 1) & 255) << 8
  return mix(mix(grid[a + c], grid[b + c], s), mix(grid[a + d], grid[b + d], s), t)
}
function fbm(x, z, oct) {
  let y = 0,
    a = 0.56
  for (let i = 0; i < oct; i++) {
    y += a * noise(x, z)
    a *= 0.52
    const t = 1.6 * x + 1.3 * z
    x = 1.3 * x - 1.6 * z + 5
    z = t
  }
  return y
}
export function ridge(x, z) {
  let h = 0,
    a = 0.64,
    w = 1
  for (let n = 0; n < 7; n++) {
    let k = 1 - Math.abs(noise(x, z))
    k *= k * w
    h += a * k
    w = clamp(k * 2, 0.24, 1)
    a *= 0.5
    const t = 1.67 * x + 1.26 * z
    x = 1.26 * x - 1.67 * z + 2
    z = t
  }
  return h
}
function valley(x, z) {
  const f = fbm(x * 0.066, z * 0.066, 5),
    w = fbm(x * 0.23, z * 0.23, 5)
  const rim = Math.hypot(x * 0.94, z * 0.79) + 9 * f
  const coast =
    x -
    (10 * Math.cos(z * 0.105) +
      5 * Math.sin(z * 0.058) +
      4 * Math.sin(z * 0.19 + 1.1) -
      2 +
      13 * smooth(-9, -32, z) * Math.sin(z * 0.12))
  const shore = Math.abs(coast) + 1.9 * w + 2 * f - (3.5 + 8 * smooth(-2, 24, z) + 1.4 * Math.cos(z * 0.21))
  const hills = 2 + 2.6 * f + 0.58 * w + 1.3 * noise(x * 0.16, z * 0.11)
  const peaks = ridge(0.019 * x + f * 0.08, z * 0.024 + 9 + w * 0.034)
  const wall = smooth(27, 68, rim)
  const upper = smooth(58, 107, rim)
  let y = hills + (peaks * 10 + 3 + 5 * f) * wall + (peaks * 6 + 1) * upper
  const spine = smooth(17, 43, Math.abs(x) + 2 * f) * smooth(8, -18, z)
  y += spine * (3 + 7 * peaks + 5 * f)
  const plateau = Math.hypot((x + 4) * 0.91, z) + w * 1.35
  y = mix(y, 4.7 + 1.7 * smooth(8, 3, plateau) + w * 0.84 + f, 0.97 * smooth(13, 6, plateau))
  if (rim < 79) {
    const trench = shore * (0.66 + 0.36 * smooth(12, 2, plateau)) + 0.23 * w
    y = mix(
      Math.max(0.45, y),
      trench,
      smooth(Math.max(4, y * 1.35 + 2), -0.4, shore) * (1 - smooth(51, 79, rim)),
    )
    if (shore < 0) y = mix(Math.max(-6, trench), y, smooth(51, 79, rim))
  }
  return y
}

// Fine cells around the lake, progressively coarser rings at the distant peaks.
const M = 384,
  N = M * 2 + 1
function world(i) {
  const t = Math.abs(i - M)
  return Math.sign(i - M) * (t * 0.161 + Math.pow(Math.max(0, t - 260) / 124, 2) * 152)
}
const coords = Float32Array.from({ length: N }, (_, i) => world(i))
function cell(x) {
  const a = Math.abs(x)
  if (a < 0.161 * 260) return M + x / 0.161
  const b = 152 / 124 ** 2
  return clamp(
    M + Math.sign(x) * (260 + (Math.sqrt(0.161 ** 2 + 4 * b * (a - 260 * 0.161)) - 0.161) / (2 * b)),
    0,
    N - 1.00001,
  )
}
export function atmosphereNoise() {
  const n = 512,
    data = new Uint8Array(n * n * 4),
    r = random(13)
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      z = i >> 9
    let a = 0
    for (let k = 1; k <= 8; k++) a += noise((x * (256 >> k)) / n, (z * (256 >> k)) / n) * Math.pow(0.58, k)
    data[4 * i] = r() * 255
    data[4 * i + 1] = clamp(128 + 113 * a, 0, 255)
    data[4 * i + 2] = clamp(128 + 127 * fbm(x * 0.5, z * 0.5, 4), 0, 255)
    data[4 * i + 3] = 255
  }
  const tex = new T.DataTexture(data, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.needsUpdate = true
  return tex
}
export function landscape(material) {
  const geo = new T.PlaneGeometry(1, 1, N - 1, N - 1)
  const pos = geo.attributes.position,
    base = new Float32Array(N * N)
  const tint = new T.BufferAttribute(new Float32Array(N * N * 3), 3)
  geo.setAttribute('color', tint)
  const sandTint=name=>({dunes:1,steppe:.33,mesa:.76})[name]||0
  let biome
  function region(name = 'valley') {
    if (biome === name) return false
    biome = name
    for (let j = 0, i = 0; j < N; j++)
      for (let k = 0; k < N; k++, i++) {
        const x = coords[k],
          z = coords[j]
        let y
        if (name === 'valley') y = valley(x, z)
        else {
          const f = fbm(x * 0.042 + 3, z * 0.042, 6),
            w = fbm(x * 0.136, z * 0.136, 5)
          const d = Math.hypot(x, z)
          const h = ridge(x * 0.024 + 7 + w * 0.05, z * 0.026 + f * 0.08)
          if (name === 'coast')
            y = 1.6 + f * 7 + w * 1.7 + h * 3 + Math.sin(x * 0.15 + z * 0.073) * 1.3 - d * 0.093 - z * 0.058
          if (name === 'glacier') y = 2 + f * 5 + w * 1.2 + smooth(6, 50, d) * (12 * h + 5) + h * 2.7
          if (name === 'dunes')
            y =
              2.5 +
              f * 4 +
              0.52 * w +
              Math.sin(0.44 * x + 0.29 * z + 3 * f) * 1.07 +
              h * 8 * smooth(22, 70, d)
          if (name === 'meadow') y = 2.7 + f * 2 + w * 0.28 + smooth(20, 77, d) * (9 * h + 1.5)
          if(name==='steppe')y=2+f*2.7+.15*w+smooth(27,74,d)*(9*h+1)
          if(name==='mesa'){
             const mesa=smooth(.15,.43,f+.08*w)
             y=1.5+smooth(17,48,d)*(mesa*12+h*4)+w*.38+f*2
          }
          if (name === 'flat') y = 1
        }
        base[i] = y
        pos.setXYZ(i, x, y, z)
        tint.setXYZ(i, noise(x * 0.134, z * 0.134), sandTint(name), name === 'glacier' ? 1 : 0)
      }
    return true
  }
  region()
  function height(x, z) {
    const a = cell(x),
      b = cell(z),
      i = Math.floor(a),
      j = Math.floor(b),
      k = j * N + i
    return mix(
      mix(pos.getY(k), pos.getY(k + 1), a - i),
      mix(pos.getY(k + N), pos.getY(k + N + 1), a - i),
      b - j,
    )
  }
  function apply(mark) {
    const { x, z, r, tool, strength = 1 } = mark
    for (let j = Math.ceil(cell(z - r)); j <= cell(z + r); j++)
      for (let k = Math.ceil(cell(x - r)); k <= cell(x + r); k++) {
        const i = j * N + k,
          dx = coords[k] - x,
          dz = coords[j] - z,
          u = Math.hypot(dx, dz) / r
        if (u > 1) continue
        const weight = smooth(1, 0.03, u) * strength
        const y = pos.getY(i)
        if (tool === 'raise') pos.setY(i, y + weight * r * 0.32)
        if (tool === 'lower') pos.setY(i, y - weight * r * 0.32)
        if (tool === 'mountains')
          pos.setY(i, y + weight * r * (0.5 + ridge((dx / r) * 1.65, (dz / r) * 1.65)))
        if (tool === 'lake') pos.setY(i, mix(y, -1.7, clamp(weight * 3)))
        if (tool === 'level') pos.setY(i, mix(y, mark.level, clamp(weight * 1.6)))
        if (tool === 'restore') pos.setY(i, mix(y, base[i], clamp(weight * 2)))
        if (tool === 'grass' || tool === 'sand' || tool === 'snow' || tool === 'restore') {
          tint.setY(
            i,
            mix(
              tint.getY(i),
              tool === 'grass' ? -1 : tool === 'sand'?1:tool==='restore'?sandTint(biome):0,
              clamp(weight * 2),
            ),
          )
          tint.setZ(
            i,
            mix(
              tint.getZ(i),
              tool === 'snow' || (tool === 'restore' && biome === 'glacier') ? 1 : 0,
              clamp(weight * 2),
            ),
          )
        }
      }
    pos.needsUpdate = tint.needsUpdate = true
  }
  function refresh(marks) {
    if (marks) {
      for (let i = 0; i < base.length; i++) {
        pos.setY(i, base[i])
        tint.setY(i, sandTint(biome))
        tint.setZ(i, biome === 'glacier' ? 1 : 0)
      }
      for (const m of marks) apply(m)
    }
    pos.needsUpdate = tint.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  refresh()
  return { mesh: new T.Mesh(geo, material), height, apply, refresh, region }
}
