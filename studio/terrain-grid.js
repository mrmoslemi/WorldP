import * as T from './vendor/three.module.min.js'

// Build the display mesh directly in typed arrays. In particular, avoid
// making two complete spheres, and submitting the whole seabed for shadows.
export function terrainGrid(field) {
  const { w, h, table } = field
  const heights = field.reliefHeight ?? field.values
  const count = (w + 1) * (h + 1)
  const land = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  land.setAttribute('position', positions)
  // Count first, since a subarray would retain the full ocean index buffer.
  function onLand(k, l) {
    return heights[k] > 0 || heights[l] > 0 || heights[k + w] > 0 || heights[l + w] > 0
  }
  let tiles = 0
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (onLand(j * w + i, j * w + ((i + 1) % w))) tiles++
    }
  const indices = new Uint32Array(6 * tiles)
  const seaIndices = table ? new Uint32Array(6 * w * h) : null
  let n = 0
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i,
        l = j * w + ((i + 1) % w)
      const a = k + j,
        b = a + 1,
        c = a + w + 1,
        d = c + 1
      if (table) {
        const offset = k * 6
        seaIndices[offset] = a
        seaIndices[offset + 1] = c
        seaIndices[offset + 2] = b
        seaIndices[offset + 3] = b
        seaIndices[offset + 4] = c
        seaIndices[offset + 5] = d
      }
      if (!onLand(k, l)) continue
      indices[n++] = a
      indices[n++] = c
      indices[n++] = b
      indices[n++] = b
      indices[n++] = c
      indices[n++] = d
    }
  }
  land.setIndex(new T.BufferAttribute(indices, 1))
  if (table) {
    // The projected sea extends to the horizon. Keep its vertices independent
    // of the raised land and avoid intermediate JS arrays on every map switch.
    const water = new T.BufferGeometry()
    const normals = new T.BufferAttribute(new Float32Array(count * 3), 3)
    for (let j = 0; j <= h; j++) {
      for (let i = 0; i <= w; i++) {
        const k = j * (w + 1) + i
        positions.setXYZ(k, field.span * (i / w - 0.5), 0, field.span * (j / h - 0.5))
        normals.setY(k, 1)
      }
    }
    water.setIndex(new T.BufferAttribute(seaIndices, 1))
    water.setAttribute('position', positions.clone())
    water.setAttribute('normal', normals)
    return { land, water }
  }
  const water = new T.SphereGeometry(100, 256, 128, -Math.PI / 2)
  const sin = Float32Array.from({ length: w + 1 }, (_, i) => Math.sin((i / w - 0.5) * 2 * Math.PI))
  const cos = Float32Array.from(sin, (_, i) => Math.cos((i / w - 0.5) * 2 * Math.PI))
  const ring = Float32Array.from({ length: h + 1 }, (_, j) => Math.sin((Math.PI * j) / h))
  const up = Float32Array.from(ring, (_, j) => Math.cos((Math.PI * j) / h))
  function elevate(k, i, j, radius) {
    positions.setXYZ(k, radius * sin[i] * ring[j], radius * up[j], radius * cos[i] * ring[j])
  }
  return { land, water, elevate }
}

// The water is smooth. Its changing depths, reefs and lake pigment need the
// full shoreline resolution but do not require a second high-poly globe.
export function bathymetry({ w, h, lakes }, distances) {
  const pixels = new Uint8Array(w * (h + 1) * 2)
  for (let k = 0; k < distances.length; k++) {
    pixels[k * 2] = Math.min(255, Math.round(4 * distances[k]))
    pixels[k * 2 + 1] = lakes?.[k] ? 255 : 0
  }
  const texture = new T.DataTexture(pixels, w, h + 1, T.RGFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.wrapS = T.RepeatWrapping
  texture.needsUpdate = true
  return texture
}
