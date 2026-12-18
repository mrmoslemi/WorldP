import { sheetDepth, iceSurface, shapeCoasts } from './glaciation.js'
import { inlandWaters, gradeIceShore } from './lakes.js'
import { vegetationAt } from './paleo.js'
import { realms, borderRanges, borderRivers, sahulGate } from './realms.js'
import { clamp, mix, noise, ridge, smooth } from './land.js'

// This is the book's ice age. Reshape the display mesh only. The source atlas,
// its elevation samples and saved user strokes remain independently recoverable.
// Each range follows a crest. The last two columns control breadth and height.
const ranges = [
  ...borderRanges,
  // Red sandstone ridges west of the salt pan and the folded eastern divide.
  // prettier-ignore
  ...[
    [[[116.1,-22.3],[119.3,-21.6],[122.4,-22.5],[124,-22.2]],1.06,2.7],
    [[[124.9,-19.9],[128.4,-20.3],[129.6,-21.7],[132,-21.3],[134.3,-22.5]],1.17,3.54],
    [[[128.2,-25.1],[130.8,-24.4],[133.2,-25.4]],.85,2.62],
    [[[139.4,-28.9],[140.9,-30],[141.2,-32.3]],.97,3.45],
    [[[151.1,-25.1],[152.1,-27.2],[150.7,-30.6],[149,-32.3]],1.11,4.35],
    // Western escarpments, a double cordillera and the Pacific volcanic arc.
    [[[-120.8,50],[-117.2,47.5],[-115.1,45],[-112.2,44.1],[-109.4,41.4],[-107.8,39.4],[-106.1,35.6]],1.49,6.53],
    [[[-122.5,47.8],[-122,44.2],[-121,41],[-119,37.4],[-117.2,35.7]],1.02,6.03],
    [[[-110.9,32.2],[-108.1,29.3],[-106,25.1],[-104,23.5],[-103,20.2]],1.28,5.64],
    [[[-103,20.2],[-99,19.1],[-96.6,19.3],[-96.1,18.3]],1.03,5.87],
    [[[-74,6],[-76.1,2],[-78.7,-.5],[-77.6,-4.2],[-78,-7.2],[-75.8,-10.9],[-72.5,-13.7]],1.34,6.81],
    [[[-71.3,-12.1],[-68,-14.5],[-66.7,-16.2],[-67.3,-19.7],[-65.3,-23.7],[-67,-26.1]],1.03,5.28],
    [[[-69.4,-25],[-70.1,-27.2],[-69.3,-31.2],[-70.8,-33.5],[-70.2,-36.7],[-73,-40]],1.36,6.92],
    [[[-49.2,-25.2],[-45.9,-22.8],[-43.1,-22],[-41.9,-19.5],[-42.8,-16]],1.1,3.74],
    // Sahel massifs, eastern rift, Ethiopian shoulders and southern highlands.
    [[[2.2,23.9],[5.3,22.4],[7,23.2],[9.1,21.2]],1.47,3.79],
    [[[15.8,21.2],[17.6,19.6],[20,19.2],[22,16.9]],1.21,4.11],
    [[[37.7,13.4],[39.9,10.6],[37,8.6],[36.3,6.5]],1.47,5.26],
    [[[35.8,-1],[36.8,-3.3],[35.3,-6],[34.9,-8.7]],.93,4.64],
    [[[28.8,-31.1],[29.5,-29.4],[30.7,-27],[30.4,-24]],1,3.84],
    // Folded mountain arcs in eastern Europe, central Asia and the Far East.
    [[[17.1,48],[20,49.5],[24.5,48.1],[26.4,46],[25.5,45.3],[22.7,45.7]],.94,4.56],
    [[[73.1,42.4],[76.1,42.7],[79.2,42.2],[82.1,43],[85.6,43.5]],1.34,6.63],
    [[[98,52.4],[101.7,54.1],[103.2,55.8],[105.5,56.5]],1.15,4.56],
    [[[107,34.2],[110.2,33.6],[113.3,34.3],[115.7,33.7]],1.11,4.08],
    [[[115.1,25.1],[116.6,26.8],[118.5,27.7],[119.2,29.4]],.87,3.99],
    [[[101.4,17.4],[103.4,18.9],[105.8,17.3],[107.8,14],[107.5,11.8]],1.06,4.53],
  ],
  // The two flanks of the Gibraltar crossing leave a dry central pass.
  [
    [
      [-8.6, 38.2],
      [-7.7, 36.3],
      [-7.9, 34.2],
    ],
    0.67,
    2.7,
  ],
  [
    [
      [-3.1, 37.8],
      [-4.3, 36.6],
      [-4.25, 35],
      [-5.7, 33.8],
    ],
    0.69,
    3.35,
  ],
  // Pontic coast, Taurus, and the two shoulders of the monsoon basin.
  [
    [
      [28.5, 40.5],
      [32.5, 41.45],
      [35.8, 40.5],
      [39.8, 41.15],
      [42, 40.35],
    ],
    0.83,
    4.55,
  ],
  [
    [
      [28.5, 36.9],
      [31, 37.5],
      [33.5, 37.4],
      [35, 38],
      [38, 37.5],
      [41.8, 38.3],
    ],
    0.88,
    4.95,
  ],
  [
    [
      [73.1, 35.6],
      [76, 34.4],
      [78, 31.9],
      [81, 30],
      [84, 29.3],
      [87.6, 28],
      [90, 28.7],
      [93.5, 28.4],
      [96.2, 29.8],
    ],
    1.73,
    9.3,
  ],
  [
    [
      [77, 36.3],
      [81.3, 35.6],
      [84, 36.3],
      [89, 36],
      [94, 37.5],
      [98.5, 36.7],
    ],
    1.37,
    7.36,
  ],
  [
    [
      [78, 32],
      [81, 32.8],
      [84, 31.8],
      [86, 32.6],
      [89, 32.3],
      [91, 31.1],
      [95, 31.8],
      [98, 30.5],
    ],
    1.1,
    6.42,
  ],
  [
    [
      [95.2, 36.6],
      [96, 34],
      [97.8, 31.7],
      [98.1, 28.5],
      [97.1, 26.7],
    ],
    1.23,
    6.73,
  ],
  [
    [
      [73, 20.8],
      [73.7, 18.3],
      [75.2, 14.3],
      [76.2, 11.3],
      [77.4, 8.7],
    ],
    1.05,
    4.52,
  ],
  [
    [
      [86, 21.5],
      [83, 18.8],
      [80.2, 16.9],
      [79, 13.3],
    ],
    0.93,
    3.55,
  ],
  [
    [
      [37, 13],
      [40, 17],
      [40, 21],
      [38, 27],
    ],
    1.6,
    4.6,
  ],
  [
    [
      [40, 39],
      [45, 36],
      [47, 34],
      [49, 31],
      [52, 29],
      [56, 28],
    ],
    1.6,
    5.7,
  ],
  [
    [
      [48, 37],
      [52, 36],
      [57, 37],
      [60, 36],
    ],
    1.17,
    4.7,
  ],
  [
    [
      [-1, 43],
      [3, 42.6],
    ],
    1.2,
    5.8,
  ],
  [
    [
      [5, 45],
      [8, 46],
      [12, 46.6],
      [15, 47],
    ],
    1.45,
    7.8,
  ],
  [
    [
      [78, 45],
      [87, 48],
      [91, 50],
      [100, 51],
    ],
    2.25,
    6.1,
  ],
  [
    [
      [118, 55],
      [125, 57],
      [133, 58],
      [139, 58],
      [152, 62],
    ],
    1.85,
    5.4,
  ],
  [
    [
      [132, 46],
      [135, 48],
      [138, 51],
      [140, 54],
    ],
    1.5,
    4.75,
  ],
  [
    [
      [99, 22],
      [101, 26],
      [103, 30],
      [106, 35],
      [109, 36],
    ],
    1.6,
    5.5,
  ],
  [
    [
      [96, 5],
      [100, 1],
      [103, -4],
      [108, -6],
      [114, -7],
      [120, -8],
    ],
    1.34,
    6.5,
  ],
  [
    [
      [111, -2],
      [114, 0],
      [116, 4],
      [118, 6],
    ],
    1.52,
    5.6,
  ],
  [
    [
      [133, -3],
      [140, -4],
      [145, -6],
      [149, -8],
    ],
    1.8,
    6.9,
  ],
  [
    [
      [145, -15],
      [144, -19],
      [147, -23],
      [150, -28],
      [149, -35],
      [146, -37],
    ],
    1.45,
    4.2,
  ],
  [
    [
      [-86, 34],
      [-81, 38],
      [-76, 42],
      [-71, 45],
    ],
    1.75,
    4.5,
  ],
  [
    [
      [-73, -40],
      [-72, -46],
      [-70, -52],
    ],
    1.7,
    6.8,
  ],
]
// Rivers and tidal channels. The Toman and the rift lake already exist on the
// source globe. The Astera leaves the rift on its way to the southern bay.
const streams = [
  ...borderRivers,
  // Tributaries share exact junctions with the trunk streams below.
  // prettier-ignore
  ...[
    [[143.5,-18.3],[141.5,-19.6],[141.1,-21.4],[139.4,-22.3],[138.1,-23.9]],
    [[146.9,-23],[144.5,-23.6],[142.2,-23],[140.1,-25.2],[137.1,-25.5]],
    [[130.1,-21.9],[131.7,-23.4],[133.7,-23.5],[136.1,-24.3]],
    [[148.5,-28.6],[147.3,-29.9],[147.4,-31.2],[144.3,-31.9],[143.4,-34.8]],
    [[131.8,-19.9],[132.4,-18.6],[135,-17.4],[135.9,-15],[134.8,-13.4],[136,-10.2],[135.4,-8.6],[136.1,-6.7],[137.8,-5.7],[140.1,-6.7],[141,-8.8],[143,-10.3],[143.7,-12.1],[146,-13.5]],
    [[122,-22.4],[120.7,-23.3],[118.4,-22.9],[116,-24.6],[112,-24.4]],
    [[-106.9,40.5],[-108.5,39.1],[-110.4,38.2],[-111.4,36.4],[-113.8,35.7],[-114.5,32.9],[-114.6,30],[-114.4,28.5]],
    [[-110.2,42.5],[-109.1,40.7],[-109.6,39.6],[-110.4,38.2]],
    [[-105.4,38.4],[-101.5,37.9],[-97.3,36.4],[-94,36.3],[-91,34]],
    [[-79.9,40.6],[-81.8,38.8],[-84.4,38],[-87.4,37.6],[-90.1,36.5],[-91,34]],
    [[-86.5,43.3],[-85.1,43.9],[-82.8,43.68]],
    [[-81.45,42.17],[-78.7,43.2],[-76.2,43.7],[-73.1,45.5],[-68.6,46.6],[-64.4,45.1],[-62.1,43.7],[-61.8,42.1],[-59.9,40.5]],
    [[-75.1,-2.1],[-73,-3.4],[-72,-5.3],[-68,-4]],
    [[-68.6,2.7],[-66.5,1.9],[-65.6,.6],[-62,-.3],[-60.7,-2.3],[-57,-3]],
    [[-71.5,-10.8],[-68,-10.1],[-66.4,-8.3],[-63.5,-7.7],[-62,-5]],
    [[-55.3,-13.2],[-55.5,-10],[-54.1,-8.4],[-54.7,-6.8],[-53,-3]],
    [[-50.1,-11],[-48.6,-8.7],[-49.5,-5.7],[-48.2,-3.4],[-50,-1]],
    [[-10.4,10.3],[-8.3,12.4],[-5,13.1],[-3.4,15],[-1.9,15.2],[1,13.7],[4.3,10.4],[6,9]],
    [[19.2,8.6],[17.8,10.2],[16.4,11.1],[15.42,13.69]],
    [[27.7,-11.2],[26.1,-8.4],[26.6,-6.5],[24,-3.1],[22.1,-1.7],[20,-2]],
    [[26,3.5],[24.5,2.7],[21.5,3],[20.7,1.5],[20,-2]],
    [[20,-13],[22,-15.3],[25.1,-15.8],[27.2,-17.9],[30,-16.9],[34.6,-18.8],[38.8,-19.6]],
    [[9.5,46.6],[8.6,47.9],[8.6,49.8],[6.9,50.7],[5.8,52.3],[3.4,53.8],[1.8,56.1]],
    [[33.9,55.2],[38.5,56.8],[42.9,55.8],[47.9,55.4],[49.1,52.4],[47.5,50.5],[48.3,48.8],[49.1,46.1]],
    [[32,53.2],[30.7,51.4],[32.6,49.7],[34.6,48.5],[33,46.9],[31,44]],
    [[81.3,43.7],[79.5,44.3],[76.5,44.2],[75.2,45.4],[75.94,46.21]],
    [[98.9,50.8],[101.4,49.7],[104,50.1],[106,51],[107.12,53.42]],
    [[106.3,53],[102.8,54.2],[101.5,56.5],[97.1,57.3],[96.9,60.1],[98,64.5]],
    [[89.6,49.2],[88.8,52.6],[91.3,54.3],[90.6,57.2],[91.7,59.8],[89.8,64.4]],
    [[96.2,34.4],[100.1,35.8],[103.3,35.1],[105.8,38],[108.4,40.2],[111,39.2],[111.4,36.2],[114.3,35.3],[118.6,36.4],[123,37.7],[125.3,39.2],[128.4,38.9]],
    [[101,31.9],[103.5,30.2],[104,28]],
    [[110.8,25.7],[112.7,27.3],[113,29.3],[116,30]],
    [[96.2,29.3],[98.2,25.9],[100.8,22.6],[100.4,20.7],[102.7,18.7],[104.2,15.1],[105.2,11.3],[106.7,7.3],[109.4,6.6]],
  ],
  // From the Anatolian highlands to the twin mouths on the Hormuz plain.
  [
    [40.1, 39.6],
    [38.3, 38.5],
    [39.5, 37.3],
    [38.2, 36.45],
    [39.8, 35.2],
  ],
  [
    [37, 39.7],
    [34.2, 38.7],
    [33.1, 39.6],
    [34.4, 40.6],
    [36.1, 42.6],
  ],
  [
    [43.4, 37.8],
    [42.2, 36.9],
    [44, 34.8],
    [44.7, 32.2],
    [47.1, 29.5],
  ],
  // Snowmelt through the Punjab, Ganges plain and braided Bengal delta.
  [
    [78, 33.2],
    [75.4, 32.7],
    [73.8, 30.6],
    [72.8, 29.8],
    [69.3, 28.2],
  ],
  [
    [79.6, 30.2],
    [78.2, 28.6],
    [79.6, 27.2],
    [82, 25.6],
    [84.4, 25.4],
    [86.6, 25.7],
    [88.5, 24],
    [89, 20.2],
  ],
  [
    [77, 29.7],
    [77.6, 27.4],
    [79.2, 26],
    [82, 25.6],
  ],
  [
    [86, 28.7],
    [86.4, 26.8],
    [86.6, 25.7],
  ],
  [
    [90, 30],
    [94.8, 30.5],
    [95.7, 28.4],
    [93, 26.5],
    [90, 26],
    [89.7, 24],
    [90.9, 22.5],
    [90.5, 19.3],
  ],
  [
    [88.5, 24],
    [90.9, 22.5],
    [91.9, 19.4],
  ],
  [
    [88.5, 24],
    [87.7, 22.6],
    [88.4, 19.3],
  ],
  [
    [81.7, 22.5],
    [78.5, 22],
    [76.8, 21.4],
    [74.6, 21.8],
    [71.7, 21.1],
    [68.8, 20.4],
  ],
  [
    [74.5, 19.2],
    [77.3, 18.6],
    [79, 19.2],
    [80.5, 18.3],
    [82.4, 16.4],
    [83, 15.2],
  ],
  [
    [75.6, 16.9],
    [77.4, 16.2],
    [80, 16.4],
    [81.3, 15.1],
    [82.3, 14.5],
  ],
  [
    [76.2, 12.5],
    [77.4, 12.1],
    [78.2, 10.8],
    [79.4, 11.1],
    [80.7, 10.5],
  ],

  [
    [19, 6],
    [15, 7],
    [12, 6],
    [10, 7],
    [9, 5],
    [7, 3.2],
  ],
  [
    [17, 7],
    [14, 9],
    [9, 8],
    [6, 9],
    [2, 8],
    [0, 5.1],
  ],
  [
    [20, -2],
    [16, -1],
    [14, -3],
    [11, -4],
    [10, -6],
  ],
  [
    [51, 30],
    [53, 28],
    [56, 26],
    [57.2, 25],
  ],
  [
    [98, 30],
    [104, 28],
    [109, 31],
    [112, 32],
    [116, 30],
    [121, 31],
    [124, 31],
    [125.8, 30.5],
    [128, 31.8],
  ],
  [
    [114, 51],
    [121, 53],
    [127, 50],
    [130, 50],
    [133, 52],
    [137, 52],
    [144, 53],
  ],
  [
    [128, 57],
    [129, 54],
    [127, 50],
  ],
  [
    [114, 1],
    [112, 1],
    [109, 2],
    [106, 1],
    [103, 2],
    [100, 0],
    [98, -2],
  ],
  [
    [114, 0],
    [112, -2],
    [114, -5],
    [117, -6],
    [119.1, -6.7],
  ],
  [
    [-73, -6],
    [-68, -4],
    [-62, -5],
    [-57, -3],
    [-53, -3],
    [-50, -1],
    [-45, 0],
  ],
  [
    [-64, -14],
    [-60, -12],
    [-59, -6],
    [-57, -3],
  ],
  // Rivers of the southern grasslands and meltwater along the road to Tamar.
  [
    [-49.7, -18],
    [-52.4, -20.4],
    [-54.6, -23.5],
    [-54.4, -25.1],
    [-55.5, -27.5],
    [-58.4, -27.6],
    [-59.2, -29.3],
    [-60.6, -31.2],
    [-60.4, -33.5],
    [-58.3, -34.5],
    [-56.2, -35.3],
    [-52.5, -36.7],
  ],
  [
    [-57.5, -16.2],
    [-58.4, -19.2],
    [-57.3, -22],
    [-57.6, -24.2],
    [-57.2, -25.7],
    [-58.4, -27.6],
  ],
  [
    [-70.3, -35.8],
    [-68, -36.4],
    [-66.7, -36.5],
    [-65.3, -37.4],
    [-63.5, -38.7],
    [-61.8, -39],
    [-60, -39.8],
    [-57.2, -40.3],
    [-55.6, -41],
  ],
  [
    [-95, 49],
    [-92, 44],
    [-94, 39],
    [-91, 34],
    [-90, 29],
    [-90, 26],
  ],
  [
    [-111, 46],
    [-106, 44],
    [-102, 41],
    [-98, 41],
    [-94, 39],
  ],
  [
    [82, 49],
    [78, 51],
    [77, 54],
    [73, 58],
    [70, 62],
    [73, 68],
  ],
  [
    [11, 48],
    [16, 47],
    [20, 46],
    [23, 44],
    [29, 45],
    [33, 44.3],
  ],
]
// Interpolate through every confluence. A little sideways displacement
// varies the bend radius without moving the mouths or any surveyed border.
function channel(path) {
  const result = []
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 2] ?? path[i - 1],
      b = path[i - 1],
      c = path[i],
      d = path[i + 1] ?? c
    const dx = c[0] - b[0],
      dz = c[1] - b[1],
      length = Math.hypot(dx, dz)
    const steps = Math.ceil(length / 0.24)
    for (let m = 0; m < steps; m++) {
      const t = m / steps,
        u = 1 - t
      const axis = (k) =>
        mix(b[k], c[k], t * t * (3 - 2 * t)) + 0.5 * t * u * (u * (c[k] - a[k]) - t * (d[k] - b[k]))
      const x = axis(0),
        z = axis(1)
      const wander = 4 * t * u * (0.28 * noise(x * 1.14, z * 1.14) + 0.087 * noise(x * 2.7, z * 2.7))
      result.push([x - (dz * wander) / length, z + (dx * wander) / length])
    }
  }
  result.push(path.at(-1))
  return result
}

// Rasterize only the bounds of each segment. Use the same signed distances
// for the globe and for every detailed regional projection.
function trace(field, path, width, deposit) {
  const { w, h, values } = field
  for (let n = 1; n < path.length; n++) {
    const [x0, z0] = path[n - 1],
      [x1, z1] = path[n]
    const dx = x1 - x0,
      dz = z1 - z0,
      d2 = dx * dx + dz * dz
    const left = Math.floor(((180 + Math.min(x0, x1) - width) * w) / 360)
    const right = Math.ceil(((180 + Math.max(x0, x1) + width) * w) / 360)
    const north = Math.floor(((90 - Math.max(z0, z1) - width) * h) / 180)
    const south = Math.ceil(((90 - Math.min(z0, z1) + width) * h) / 180)
    for (let j = north; j <= south; j++)
      for (let i = left; i <= right; i++) {
        const k = j * w + i
        if (values[k] <= 0) continue
        const x = (i * 360) / w - 180,
          z = 90 - (j * 180) / h
        const a = x - x0,
          b = z - z0,
          t = clamp((a * dx + b * dz) / d2)
        const dist = Math.hypot(a - t * dx, b - t * dz)
        if (dist < width) deposit(k, dist, x, z, (n - 1 + t) / (path.length - 1))
      }
  }
}
export function revise(field) {
  const { w, h, values, cover } = field
  shapeCoasts(field)
  inlandWaters(field)
  const crests = new Float32Array(values.length)
  const river = (field.river = new Float32Array(values.length))
  for (const [path, size, peak] of ranges)
    trace(field, path, size * 1.52, (k, d, x, z) => {
      const spine = 1 - smooth(0, size * 1.48, d + 0.51 * noise(x * 0.92, z * 0.89))
      const detail = 0.84 + 0.23 * noise(x * 0.59, z * 0.65) + 0.16 * noise(x * 1.64, z * 1.61)
      crests[k] = Math.max(crests[k], spine * peak * detail)
    })
  for (const path of streams) {
    const boundary = borderRivers.includes(path)
    trace(field, boundary ? path : channel(path), 0.74, (k, d, x, z, t) => {
      const width = boundary ? 0.58 : 0.39 + 0.22 * smooth(0.06, 0.89, t)
      const bank = 1 - smooth(0.04, width, d + noise(x * 1.62, z * 1.55) * 0.049)
      river[k] = Math.max(river[k], bank)
    })
  }
  for (let j = 0; j <= h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i
      const x = (i * 360) / w - 180,
        z = 90 - (j * 180) / h
      // Join sea and land ice before the ocean cells are discarded. Cast
      // the same surface over both, with no shoreline inside the sheet.
      const depth = sheetDepth(x, z)
      // A few missing source cells inside Antarctica would otherwise
      // punch a hole through the southern strip next to the chart cut.
      const iceOverSea = (z >= 38 && depth >= 0) || z <= -80
      if (values[k] <= 0 && (!iceOverSea || field.lakes[k])) {
        if (field.lakes[k] && field.zones) field.zones[k] = -1
        cover[k] = 0
        continue
      }
      const cap = 1 - smooth(68, 89, Math.abs(z))
      const ripple = noise(x * 0.32, z * 0.48) * cap,
        detail = noise(x * 1.7, z * 1.54) * cap
      // Keep the passage to Tala open even at the book's low sea level.
      // The two narrower sea cuts divide the shelf into pilotable islands.
      if (x > 95 && x < 135 && z > -14 && z < 10) {
        const shoal = 0.15 * detail + 0.16 * noise(x * 0.75, z * 0.61)
        const mouth = x > 113 && Math.abs(z - sahulGate(x) - shoal) < 0.74 + 0.25 * ripple + 0.14 * detail
        const east =
          z < 4 &&
          z > -9.3 &&
          Math.abs(x - (119 + 0.6 * Math.sin(z * 0.92) + 0.3 * ripple + shoal)) < 0.47 + 0.13 * detail
        const west =
          z < 6 &&
          z > -9 &&
          Math.abs(x - (105.1 - z * 0.64 + 0.54 * Math.sin(z * 1.1) + shoal)) < 0.61 + 0.15 * ripple
        if (mouth || east || west) {
          values[k] = -1.45
          cover[k] = river[k] = 0
          continue
        }
      }
      const ice = cover[k] === 3
      let y = values[k]
      // Remove the old ice offset where the reconstructed ground is open.
      if (ice && z > 39 && depth < 0) y = Math.max(1.05, y - 1.6)
      // Cut rock and alpine valleys through the former solid Tibetan ice block.
      if (x > 65 && x < 108 && z > 24 && z < 43 && ice) {
        // Break up the interior with a high dry basin. The Kunlun and
        // Himalayan ranges keep distinct, irregular summits above it.
        y = 1.72 + Math.min(6.7, y * 0.32) + 1.95 * ripple + 0.95 * detail
      }
      // The Himalayan crest feeds the rivers. Keep the low Gangetic corridor
      // warm and open even where the source ice sheet descended into the plain.
      if (x > 69 && x < 97 && z > 5 && z < 36) {
        const front = 27.1 + Math.max(0, 81 - x) * 0.63 + ripple * 0.7
        const plain = 1 - smooth(front - 1.65, front + 0.6, z)
        if (plain > 0) {
          y = mix(y, Math.min(2.6, y), plain)
        }
      }
      // Keep the ridge silhouettes high without burying towns or seeding peaks at sea.
      if (y > 6) y = 6 + (y - 6) * 0.61
      y = Math.max(y, 1.35 + crests[k])
      // Broken spurs and saddles on mountain faces, fading into the plains.
      if (y > 3 && depth < 0) y += smooth(3, 6.9, y) * (ridge(x * 0.82 + 4, z * 0.91) - 0.48) * 1.97
      cover[k] = vegetationAt(x, z, y, depth, ripple)
      // Wind combs the exposed sand into parallel slip faces. Fade the
      // crests away above rock and where the caravans approach water.
      if (
        cover[k] === 2 &&
        ((x > -18 && x < 60 && z > 11 && z < 36) || (x > 113 && x < 144 && z < -16 && z > -32))
      ) {
        const wind = 0.56 * x + 1.9 * z + 2.7 * noise(x * 0.16, z * 0.14) + 0.62 * ripple + 0.16 * detail
        const slip = 0.5 + 0.5 * Math.sin(2.4 * wind + 0.48 * Math.sin(4.8 * wind))
        const drift = smooth(-0.48, 0.57, noise(0.27 * x + 8, 0.22 * z) + 0.43 * ripple)
        y += (0.09 + 0.35 * drift) * slip ** 2 * (1 - smooth(2, 3.8, y)) * (1 - river[k])
      }
      if (x > 65 && x < 108 && z > 24 && z < 42 && (crests[k] > 6.15 || (ice && y > 7.72))) cover[k] = 3
      if (cover[k] === 3) {
        y = iceSurface(x, z, y, Math.max(0, depth))
        if (field.zones) field.zones[k] = -1
      }
      // A stream starts below the ice and narrows as it climbs the valleys.
      if (cover[k] === 3) river[k] = 0
      else if (river[k]) river[k] *= 1 - 0.8 * smooth(4.4, 8.35, y)
      if (river[k] > 0) y = mix(y, Math.min(y, 1.48), Math.sqrt(river[k]) * 0.83)
      values[k] = Math.max(0.22, y)
    }
  // Where ranges reach open water, ease the last half degree of rock
  // into headlands. Retain the surveyed waterline and the steep ice front.
  const reach = Math.round((0.55 * w) / 360)
  if (reach > 0) {
    for (let k = w * reach; k < values.length - w * reach; k++) {
      if (values[k] < 1.9 || cover[k] === 3) continue
      const x = k % w
      for (let d = 1; d <= reach; d++) {
        const west = x < d ? k + w - d : k - d,
          east = x + d >= w ? k - w + d : k + d
        if (values[west] > 0 && values[east] > 0 && values[k - w * d] > 0 && values[k + w * d] > 0) continue
        const rise = smooth(0, reach + 1, d)
        values[k] = mix(Math.min(values[k], 1.22 + 0.24 * values[k]), values[k], rise)
        break
      }
    }
  }
  gradeIceShore(field)
  // Shape a small terrace at each authored coordinate, retaining the exact coast.
  for (const r of realms) {
    const [a, b] = r.center
    trace(
      field,
      [
        [a - 0.01, b],
        [a + 0.01, b],
      ],
      3.5,
      (k, d) => {
        if (cover[k] !== 3) values[k] = mix(1.98, values[k], smooth(0.58, 3.5, d))
      },
    )
  }
  return field
}
