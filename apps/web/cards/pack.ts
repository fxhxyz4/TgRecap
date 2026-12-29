export type Circle = { x: number; y: number; r: number }

const touches = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 0.01

const tangent = (a: Circle, b: Circle, r: number): Circle[] => {
  const d = Math.hypot(b.x - a.x, b.y - a.y)

  const ra = a.r + r
  const rb = b.r + r
  if (d === 0 || d > ra + rb) return []

  const along = (d * d + ra * ra - rb * rb) / (2 * d)
  const across = Math.sqrt(Math.max(ra * ra - along * along, 0))

  const ux = (b.x - a.x) / d
  const uy = (b.y - a.y) / d

  return [1, -1].map(side => ({
    x: a.x + ux * along - uy * across * side,
    y: a.y + uy * along + ux * across * side,
    r,
  }))
}

export const packCircles = (weights: number[], width: number, height: number): Circle[] => {
  const placed: Circle[] = []
  for (const weight of weights) {
    const r = Math.sqrt(Math.max(weight, 4))
    if (placed.length < 2) {
      const [first] = placed
      placed.push(first ? { x: (first.r + r) * 0.8, y: (first.r + r) * 0.6, r } : { x: 0, y: 0, r })
      continue
    }

    const options = placed
      .flatMap((a, i) => placed.slice(i + 1).flatMap(b => tangent(a, b, r)))
      .filter(option => placed.every(other => !touches(option, other)))

    placed.push(options.sort((a, b) => Math.hypot(a.x, a.y * 0.9) - Math.hypot(b.x, b.y * 0.9))[0]!)
  }

  const left = Math.min(...placed.map(c => c.x - c.r))

  const right = Math.max(...placed.map(c => c.x + c.r))
  const top = Math.min(...placed.map(c => c.y - c.r))

  const bottom = Math.max(...placed.map(c => c.y + c.r))
  const scale = Math.min(width / (right - left), height / (bottom - top))

  return placed.map(c => ({
    x: width / 2 + (c.x - (left + right) / 2) * scale,
    y: height / 2 + (c.y - (top + bottom) / 2) * scale,
    r: c.r * scale,
  }))
}
