import type { Skin } from './skin'
import { paintSpot } from './plet'
export { paintSpot }

/**
 * Farve pr. punkt på huden: rød, grøn, blå ganget med styrken, og styrken.
 * `tones` har én farve [r, g, b, styrke] pr. muskel i klippet.
 */
export function paintMuscles(skin: Skin, tones: number[][], passes: number) {
  const { triangles } = skin
  const count = skin.points.length / 3
  const weights = new Float32Array(count * 4)
  const share = new Float32Array(count)
  let start = 0
  skin.clip.header.counts.forEach((size, group) => {
    const tone = group ? tones[group - 1] : undefined
    for (let i = start; i < start + size; i++) {
      const v = triangles[i]
      share[v]++
      if (!tone) continue
      for (let c = 0; c < 3; c++) weights[4 * v + c] += tone[c] * tone[3]
      weights[4 * v + 3] += tone[3]
    }
    start += size
  })
  for (let i = 0; i < count; i++) {
    share[i] = 1 / Math.max(1, share[i])
    for (let c = 0; c < 4; c++) weights[4 * i + c] *= share[i]
  }
  // Kun langs huden, så en hånd på brystet ikke bliver farvet med.
  const next = new Float32Array(count * 4)
  for (let pass = 0; pass < passes; pass++) {
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, d] = [4 * triangles[i], 4 * triangles[i + 1], 4 * triangles[i + 2]]
      for (let c = 0; c < 4; c++) {
        const sum = (weights[a + c] + weights[b + c] + weights[d + c]) / 3
        next[a + c] += sum
        next[b + c] += sum
        next[d + c] += sum
      }
    }
    for (let i = 0; i < count; i++) for (let c = 0; c < 4; c++) weights[4 * i + c] = next[4 * i + c] * share[i]
    next.fill(0)
  }
  return weights
}
