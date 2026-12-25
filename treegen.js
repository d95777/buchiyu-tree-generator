/*!
 * 部分算法摘自 https://github.com/SamG-Coder/ProcThreeTree/tree/v2.25.0/src
 * 不吃鱼适配：合并依赖、按需导出函数、移除无关代码并使用中文注释。
MIT License

Copyright (c) 2026 SamG-Coder and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/

// 独立的可复现随机流（random.js 1–9）
export function random(seed) {
  return () => {
    let t = (seed = (seed + 0x6d2b79f5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// 周期噪声及胞元距离（noise.js 2–65）
const {floor,abs,round,PI,max,min}=Math
const smooth = (x) => x * x * (3 - 2 * x)
const mix = (a, b, k) => a + (b - a) * k
const wrap = (i, size) => (i >= 0 && i < size ? i : i - floor(i / size) * size)
export function noiseSource(seed) {
  const rng = random(seed),
    data = Float32Array.from({ length: 65536 }, rng)
  const grids = new Map()
  function neighbours(w, h) {
    const points = new Float64Array(w * h * 18)
    let offset = 0
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const k = wrap(y + j, h) * 256 + wrap(x + i, w)
            points[offset++] = i + data[k]
            points[offset++] = j + data[(k + 8117) & 65535]
          }
      }
    grids.set(w * 256 + h, points)
    return points
  }
  function cells(u, v, w, h) {
    const x = u * w,
      y = v * h,
      ix = floor(x),
      iy = floor(y),
      fx = x - ix,
      fy = y - iy
    const points = grids.get(w * 256 + h) || neighbours(w, h)
    const start = (wrap(iy, h) * w + wrap(ix, w)) * 18
    let first = 8,
      second = 8
    for (let j = start; j < start + 18; j += 2) {
      const dx = points[j] - fx,
        dy = points[j + 1] - fy,
        d = dx * dx + dy * dy
      if (d < first) {
        second = first
        first = d
      } else if (d < second) second = d
    }
    return Math.sqrt(second) - Math.sqrt(first)
  }
  function noise(u, v, w, h) {
    const x = u * w,
      y = v * h,
      i = floor(x),
      j = floor(y),
      a = smooth(x - i),
      b = smooth(y - j)
    const l = wrap(i, w),
      r = l + 1 === w ? 0 : l + 1,
      d = wrap(j, h) * 256,
      t = d + 256 === h * 256 ? 0 : d + 256
    return mix(mix(data[d + l], data[d + r], a), mix(data[t + l], data[t + r], a), b)
  }
  return { noise, cells }
}

// 裂隙轮廓（bark-patterns.js 7–12）
const clamp = (n) => min(1, max(0, n))
const ridge = (t) => abs(t - round(t)) * 2
const cut = (d, width) => {
  const t = clamp(1 - abs(d) / width)
  return t * t * (3 - 2 * t)
}

// 按树种生成纵向沟槽与横向裂口（bark-patterns.js 110–180）
const fracturesByType = {
  'Douglas Fir': { across: 10, along: 3, forks: 26, width: 0.29, checks: 0.16, rough: 1.18 },
  'Aleppo Pine': { across: 11, along: 5, forks: 28, width: 0.2, checks: 0.66, rough: 1.05 },
  'Apricot Tree': { across: 15, along: 9, forks: 23, width: 0.23, checks: 0.85, rough: 1.0 },
  furrowed: { across: 18, along: 5, forks: 32, width: 0.235, checks: 0.24, rough: 0.83 },
  reticulate: { across: 16, along: 6, forks: 23, width: 0.245, checks: 0.28, rough: 0.93 },
  diamond: { across: 13, along: 5, forks: 16, width: 0.29, checks: 0.24, rough: 0.83 },
  plate: { across: 14, along: 7, forks: 32, width: 0.235, checks: 0.88, rough: 1.22 },
  block: { across: 10, along: 7, forks: 23, width: 0.235, checks: 0.91, rough: 1.22 },
  cork: { across: 13, along: 5, forks: 32, width: 0.29, checks: 0.64, rough: 1.8 },
  shaggy: { across: 17, along: 3, forks: 34, width: 0.19, checks: 0.24, rough: 0.83 },
}

export function fractures(type, pattern, noise, period, depth) {
  const block = type === 'block'
  const cork = type === 'cork'
  const shag = type === 'shaggy'
  const net = type === 'reticulate'
  const diamond = type === 'diamond'
  const profile = fracturesByType[pattern] ?? fracturesByType[type]
  const { width: splitWidth, checks, rough } = profile
  const columns = period(profile.across)
  const forks = period(profile.forks)
  const ginkgo = pattern === 'Ginkgo'
  const length = period(ginkgo ? 9 : profile.along)
  const redOak = pattern === 'Northern Red Oak'
  return (sample) => {
    const { x, y, grain, chip, grit, face, drift } = sample
    const splinter = noise(x, y, 83, 14) - 0.5
    const ragged = rough * (0.15 * chip + 0.078 * grit + 0.16 * splinter)
    const bend = noise(x, y, columns, length) - 0.5
    const lean = diamond ? 3 * y : net ? 2 * y : 0
    const axis = x * columns + 0.94 * bend + ragged + lean + 0.33 * grain
    const gap = abs(axis - round(axis))
    const width = splitWidth * (1.13 + 0.78 * grain + 0.52 * chip + 0.6 * splinter)
    const open = clamp(0.78 + 1.55 * (face - 0.5) + 0.75 * chip)
    const seam = cut(gap, width) * open
    const lip = cut(gap - width, width) * open

    const fork = x * forks - lean + 1.54 * grain - 0.83 * bend + ragged
    const branch =
      cut(ridge(fork), diamond ? 0.53 : 0.41) *
      clamp((diamond || net ? 0.8 : 0.54) - 1.23 * (face - 0.5) + 0.62 * chip)
    const cross = noise(x, y + 0.016 * bend, columns, block ? 19 : 32) + 0.097 * grit + 0.09 * splinter
    const check =
      cut(cross - 0.48, block ? 0.15 : 0.105) * clamp((block ? 0.82 : 0.64) + 1.08 * chip - 0.63 * grain)
    const split = max(seam, (diamond || net ? 0.97 : 0.63) * branch, checks * check)
    const splinters = cut(splinter + 0.19 * grit, 0.127) * clamp(0.5 + grain + chip)
    const channel = clamp(split + (cork ? 0.42 : 0.2) * splinters)
    const lift = (shag ? 0.43 : 0.18) * lip + 0.23 * splinter + 0.19 * bend + 0.17 * rough * chip
    sample.edge = gap
    sample.groove = channel
    sample.relief = sample.scar + depth * (lift + 0.18 * (face - 0.5) - 0.64 * channel)
    sample.stain =
      0.17 * grain +
      0.12 * drift +
      (redOak ? 0.34 * lip : ginkgo ? 0.21 * bend : 0.12 * splinter) +
      (block ? 0.23 * (cross - 0.5) : 0)
    sample.fleck = shag ? lip : check * checks
    if (pattern === 'Douglas Fir') {
      sample.relief += depth * (0.17 * lip - 0.21 * seam)
      sample.fleck = clamp(lip + 0.45 * branch)
      sample.stain += 0.17 * lip - 0.18 * seam
    }
  }
}

const sat = clamp

// 利用三种邻域尺度估算树皮缝隙中的遮蔽（maps.js 167–187）
export function bakeCavities(height, orm, n) {
  const mask = n - 1
  const steps = [1, Math.max(2, n >> 8), Math.max(4, n >> 6)]
  for (let y = 0, i = 0; y < n; y++) {
    for (let x = 0; x < n; x++, i++) {
      const h = height[i]
      let occlusion = 0
      for (let k = 0; k < 3; k++) {
        const d = steps[k]
        const near =
          (height[y * n + ((x - d) & mask)] +
            height[y * n + ((x + d) & mask)] +
            height[((y - d) & mask) * n + x] +
            height[((y + d) & mask) * n + x]) *
          0.25
        occlusion += sat(((near - h) * n * 0.013) / d) * 0.22
      }
      orm[4 * i] *= 1 - occlusion
    }
  }
}

// 树冠密度与由上向下的遮光传播（grow.js 91–116）
const voxels = 48,
  layer = voxels * voxels
const voxel = (v, h, shift) => min(voxels - 1, max(0, Math.floor(((v / h + shift) * voxels) / 1.7)))
const voxelAt = (a, i, h) => voxel(a[i], h, 0.85) + voxels * voxel(a[i + 2], h, 0.85) + layer * voxel(a[i + 1], h, 0.08)
export function canopyDensity(pos, end, stride, h, weight) {
  const vox = new Float32Array(voxels ** 3)
  for (let i = 0; i < end; i += stride) vox[voxelAt(pos, i, h)] += weight
  for (let y = voxels - 2; y >= 0; y--)
    for (let z = 1; z < voxels - 1; z++)
      for (let x = 1; x < voxels - 1; x++) {
        const i = x + z * voxels + y * layer,
          j = i + layer
        vox[i] += 0.86 * (vox[j] * 0.4 + 0.15 * (vox[j - 1] + vox[j + 1] + vox[j - voxels] + vox[j + voxels]))
      }
  return vox
}
export function shadeCanopy(pos, tint, end, vox, h, native, strength = 1) {
  for (let i = 0; i < end; i += 3) {
    const ao = 0.18 + 0.82 * Math.exp(-vox[voxelAt(pos, i, h)] * 1.28)
    const usual = native ? 0.48 + 0.52 * ao : ao
    const shade = strength === 1 ? usual : usual ** strength
    tint[i] *= shade
    tint[i + 1] *= shade
    tint[i + 2] *= shade
  }
}

// 按连通叶片的朝向混合树冠法线（leaf-rounding.js 4–55）
export function roundNormals({ pos, nor, idx, count, triangles }, amount) {
  if (!amount || !count) return
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < 3 * count; i++) {
    lo[i % 3] = Math.min(lo[i % 3], pos[i])
    hi[i % 3] = Math.max(hi[i % 3], pos[i])
  }
  const middle = [0, 1, 2].map((k) => lo[k] + (k === 1 ? 0.35 : 0.5) * (hi[k] - lo[k]))
  const reach = [0, 1, 2].map((k) => Math.max(1e-4, k === 1 ? hi[k] - middle[k] : (hi[k] - lo[k]) / 2))
  const out = new Float32Array(3 * count)
  for (let i = 0; i < 3 * count; i += 3) {
    const way = [0, 1, 2].map((k) => (pos[i + k] - middle[k]) / reach[k] ** 2)
    way[1] *= way[1] < 0 ? 0.35 : 1
    const size = Math.hypot(...way) || 1
    for (let k = 0; k < 3; k++) out[i + k] = way[k] / size
  }
  const blade = Uint32Array.from({ length: count }, (_, i) => i)
  const root = (i) => {
    while (blade[i] !== i) i = blade[i] = blade[blade[i]]
    return i
  }
  for (let t = 0; t < 3 * triangles; t += 3) {
    const a = root(idx[t])
    blade[root(idx[t + 1])] = a
    blade[root(idx[t + 2])] = a
  }
  const facing = new Float64Array(count)
  for (let t = 0; t < 3 * triangles; t += 3) {
    const [a, b, c] = [3 * idx[t], 3 * idx[t + 1], 3 * idx[t + 2]]
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2]
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
    facing[root(idx[t])] +=
      (uy * vz - uz * vy) * out[a] + (uz * vx - ux * vz) * out[a + 1] + (ux * vy - uy * vx) * out[a + 2]
  }
  for (let v = 0; v < count; v++) {
    const i = 3 * v, side = facing[root(v)] < 0 ? -amount : amount
    const x = nor[i] * (1 - amount) + out[i] * side
    const y = nor[i + 1] * (1 - amount) + out[i + 1] * side
    const z = nor[i + 2] * (1 - amount) + out[i + 2] * side
    const size = Math.hypot(x, y, z)
    const flat = size < 1e-3
    nor[i] = flat ? out[i] * Math.sign(side) : x / size
    nor[i + 1] = flat ? out[i + 1] * Math.sign(side) : y / size
    nor[i + 2] = flat ? out[i + 2] * Math.sign(side) : z / size
  }
}

// 交错轮生的枝层（shoot-layout.js 10–28）
export function branchTiers(p) {
  const rand = random(p.seed + 2639)
  const tiers = []
  while (tiers.length < p.branches) {
    const start = tiers.length
    const count = min(p.branches - start, 4 + Math.floor(3 * rand()))
    const phase = 2 * PI * rand()
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count
      tiers.push({
        t: (start + count * (0.38 + 0.19 * f + 0.09 * rand())) / p.branches,
        angle: phase + (((i % 2) * Math.ceil(count / 2) + (i >> 1)) * 2 * PI) / count,
      })
    }
  }
  return tiers
}

