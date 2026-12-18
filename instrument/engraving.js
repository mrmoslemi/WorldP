import * as T from '../studio/vendor/three.module.min.js'
import { realms } from '../studio/realms.js'
import { displayField } from '../studio/display-field.js'

const tau = Math.PI * 2
export function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

// Graduations are drawn in the plane of the dial. 12 o'clock is local +Y.
export function dial(kind, inside = 0) {
  return paint(1024, 1024, (c, w) => {
    c.translate(w / 2, w / 2)
    const ivory = kind === 'watch' || kind === 'compass'
    const metal = kind === 'tilt' || kind === 'hours'
    const ink = ivory || metal ? '#381e10' : '#ffda83'
    c.fillStyle = ivory ? '#ffebc1' : metal ? '#dca456' : '#113237'
    c.fillRect(-512, -512, 1024, 1024)
    c.fillStyle = c.strokeStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    function ring(r, t = 2) {
      c.lineWidth = t
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.stroke()
    }
    const inner = 512 * inside
    if (kind === 'year') {
      ring(499)
      ring(inner + 4)
      for (let i = 0; i < 365; i++) {
        c.save()
        c.rotate((i * tau) / 365)
        const major = i === 0 || (i + 1) % 25 === 0
        c.fillRect(-0.85, -496, 1.7, major ? 33 : i % 5 ? 15 : 23)
        if (major) {
          c.font = 'bold 31px Georgia'
          c.fillText(String(i + 1), 0, -442)
        }
        c.restore()
      }
      return
    }
    ring(499, 4)
    ring(489, 2)
    if (inner) ring(inner + 6, 3)
    const divs = 360
    const n =
      kind === 'watch' ? 12 : kind === 'compass' ? 8 : kind === 'hours' ? 24 : kind === 'tilt' ? 24 : 24
    for (let i = 0; i < divs; i++) {
      c.save()
      c.rotate((i * tau) / divs)
      const major = i % (divs / n) === 0
      const len = major ? 40 : i % 5 === 0 ? 28 : 15
      c.fillRect(-1, -486, major ? 5 : 2, len)
      c.restore()
    }
    for (let i = 0; i < n; i++) {
      c.save()
      c.rotate((i * tau) / n)
      let label = (i * 360) / n
      if (kind === 'compass') label = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i]
      if (kind === 'tilt') label = Math.abs(90 - (label % 180))

      c.font =
        'bold ' +
        (ivory ? (kind === 'watch' ? 65 : 76) : Math.min(46, Math.max(20, 440 - inner - 9))) +
        'px Georgia'
      c.fillText(label, 0, ivory ? -384 : -(440 + inner) / 2)
      c.restore()
    }
    if (!ivory) return
    ring(327, 4)
    ring(318)
    if (kind !== 'watch') {
      for (let j = 0; j < 16; j++) {
        c.rotate(tau / 16)
        for (const s of [-1, 1]) {
          c.beginPath()
          c.moveTo(0, -(j % 2 ? 184 : 300))
          c.lineTo(s * 40, -82)
          c.lineTo(0, 0)
          c.closePath()
          c.fillStyle = s === 1 ? '#ba7c36' : '#183942'
          c.fill()
          c.stroke()
        }
      }
      ring(85, 6)
    }
  })
}

export function binding(wood = false) {
  return paint(2048, 128, (c, w, h) => {
    let seed = 123
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    c.fillStyle = wood ? '#522417' : '#12363b'
    c.fillRect(0, 0, w, h)
    if (wood) {
      for (let j = 0; j < 420; j++) {
        const a = rand() * tau
        c.strokeStyle = rand() < 0.52 ? '#ffb85321' : '#12060341'
        c.beginPath()
        const y = rand() * h
        for (let x = 0; x <= w; x += 6)
          c.lineTo(x, y + 3 * Math.sin(((tau * x) / w) * 5 + a) + 2 * Math.sin(((tau * x) / w) * 9 + a))
        c.stroke()
      }
      return
    }
    c.strokeStyle = c.fillStyle = '#edb868'
    c.lineWidth = 3
    for (let x = 0; x < w; x += 128) {
      c.save()
      c.translate(x, 64)
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8)
        c.beginPath()
        c.moveTo(0, -8)
        c.lineTo(10, -22)
        c.lineTo(0, -48)
        c.lineTo(-10, -22)
        c.closePath()
        c.stroke()
      }
      c.rotate(tau / 8)
      c.strokeRect(-42, -42, 84, 84)
      c.restore()
    }
    c.fillRect(0, 5, w, 3)
    c.fillRect(0, h - 8, w, 3)
  })
}

// Read the same reconstructed coastlines, ice and court seats as the atlas.
export async function paintedWorld() {
  const { w, h, values, cover, river } = await displayField()
  return paint(w, h, (c) => {
    const image = c.createImageData(w, h)
    for (let k = 0; k < w * h; k++) {
      const d = values[k],
        land = d > 0,
        ice = cover[k] === 3
      const edge =
        land && (values[k + 1] <= 0 || values[k - 1] <= 0 || values[k + w] <= 0 || values[k - w] <= 0)
      const light =
        (land ? 6 : 3) * Math.sin(541 * k) + Math.max(-53, Math.min(42, ((values[k - 1] || 0) - d) * 17))
      const rgb = edge
        ? [118, 71, 29]
        : ice
          ? [209, 214, 187]
          : land
            ? river?.[k] > 0.4
              ? [83, 118, 101]
              : [223 - d * 4, 185 - d * 5, 110 - d * 4]
            : [12 - d * 2, 111 + d * 12, 114 + d * 9]
      for (let t = 0; t < 3; t++) image.data[4 * k + t] = rgb[t] + light
      image.data[4 * k + 3] = 255
    }
    c.putImageData(image, 0, 0)
    for (let i = 0; i < 72; i++) {
      c.strokeStyle = i % 3 ? '#ffe89a39' : '#fff1c58c'
      c.lineWidth = i % 3 ? 0.7 : 1.6
      const x = (w * i) / 72
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, h)
      c.moveTo(0, x)
      c.lineTo(w, x)
      c.stroke()
    }
    c.textAlign = 'center'
    for (const {
      center: [lon, lat],
      name,
    } of realms) {
      c.save()
      c.translate((w * (lon + 180)) / 360, (h * (90 - lat)) / 180)
      c.scale(1 / Math.cos((lat * Math.PI) / 180), 1)
      c.fillStyle = '#742b15'
      c.strokeStyle = '#ffedb9'
      c.lineWidth = 3
      c.beginPath()
      c.arc(0, 0, 5, 0, tau)
      c.fill()
      c.stroke()
      c.font = 'bold 21px Georgia'
      c.strokeText(name.toUpperCase(), 0, -12)
      c.fillStyle = '#412919'
      c.fillText(name.toUpperCase(), 0, -12)
      c.restore()
    }
  })
}
