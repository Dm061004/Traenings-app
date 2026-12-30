import type { Skin } from './skin'

/** Fades out from the marked spot of a mistake, measured along the skin of the current pose. */
export function paintSpot(skin: Skin, region: string, radius: number) {
  const { points: p, triangles, clip } = skin
  const count = p.length / 3
  const distance = new Float32Array(count).fill(Infinity)
  let frontier: number[] = []
  for (const side of ['L', 'R']) {
    if (clip.has(region + side)) frontier.push(...clip.array(region + side, Uint16Array))
  }
  if (!frontier.length) return null
  for (const i of frontier) distance[i] = 0
  const edges = Array.from({ length: count }, (): number[] => [])
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = triangles.subarray(i, i + 3)
    edges[a].push(b)
    edges[b].push(c)
    edges[c].push(a)
  }
  while (frontier.length) {
    const next: number[] = []
    for (const a of frontier) {
      for (const b of edges[a]) {
        const d = distance[a] + Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2])
        if (d < radius && d < distance[b]) {
          distance[b] = d
          next.push(b)
        }
      }
    }
    frontier = next
  }
  return distance.map((d) => Math.max(0, 1 - d / radius))
}
