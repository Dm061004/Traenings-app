import { Vector3 } from 'three'
import type { Skin, Weights } from './skin'

/** Hvad der måles ved en fejl. `at` bruges af "off": afstanden til den rigtige udførelse. */
export interface Measure {
  kind: 'flare' | 'elbow' | 'knee' | 'lean' | 'spine' | 'neck' | 'wrist' | 'knees' | 'elbows' | 'off'
  at?: Spot
}
export type Spot = 'shoulder' | 'elbow' | 'hand' | 'hip' | 'knee' | 'heel' | 'chest'
export interface Reading {
  value: number
  unit: '°' | ' cm'
  lines: [Vector3, Vector3][]
  arc: Vector3[]
}
type Marks = ReturnType<Skin['marks']>

const mid = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5)
const UP = new Vector3(0, 1, 0)

function angle(at: Vector3, a: Vector3, b: Vector3, length: number): Reading {
  const u = a.clone().normalize()
  const v = b.clone().normalize()
  const size = u.angleTo(v)
  const axis = u.clone().cross(v)
  const arc: Vector3[] = []
  if (axis.lengthSq() > 1e-8) {
    axis.normalize()
    for (let i = 0; i <= 14; i++) arc.push(u.clone().applyAxisAngle(axis, (size * i) / 14).multiplyScalar(length * 0.5).add(at))
  }
  return {
    value: (size * 180) / Math.PI,
    unit: '°',
    lines: [u, v].map((d) => [at.clone(), at.clone().addScaledVector(d, length)] as [Vector3, Vector3]),
    arc,
  }
}
const gap = (a: Vector3, b: Vector3): Reading => ({ value: 100 * a.distanceTo(b), unit: ' cm', lines: [[a.clone(), b.clone()]], arc: [] })

/** Målet på figuren lige nu. `good` er den rigtige udførelse på samme tidspunkt. */
export function read(m: Measure, p: Marks, good: Marks, side: number): Reading {
  const hip = mid(p.hip[0], p.hip[1])
  const shoulder = mid(p.shoulder[0], p.shoulder[1])
  switch (m.kind) {
    case 'flare': return angle(p.shoulder[side], hip.sub(shoulder), p.elbow[side].clone().sub(p.shoulder[side]), 0.3)
    case 'elbow': return angle(p.elbow[side], p.shoulder[side].clone().sub(p.elbow[side]), p.hand[side].clone().sub(p.elbow[side]), 0.26)
    case 'knee': return angle(p.knee[side], p.hip[side].clone().sub(p.knee[side]), p.heel[side].clone().sub(p.knee[side]), 0.36)
    case 'lean': return angle(hip, UP, shoulder.sub(hip), 0.55)
    case 'spine': return angle(mid(hip, shoulder), p.pelvisUp, p.chestUp, 0.34)
    case 'neck': {
      // Hovedet i forhold til brystet, sammenlignet med den rigtige udførelse.
      const turn = good.headUp.clone().applyQuaternion(good.chestTurn.clone().invert()).applyQuaternion(p.chestTurn)
      return angle(p.neck, turn, p.headUp, 0.3)
    }
    case 'wrist': return angle(p.wrist[side], p.wrist[side].clone().sub(p.elbow[side]), p.hand[side].clone().sub(p.wrist[side]), 0.15)
    case 'knees': return gap(p.knee[0], p.knee[1])
    case 'elbows': return gap(p.elbow[0], p.elbow[1])
    case 'off': {
      const at = m.at!
      return at === 'chest' ? gap(p.chest, good.chest) : gap(p[at][side], good[at][side])
    }
  }
}

export interface Worst { frame: number; side: number; was: number; now: number; unit: Reading['unit'] }

/** Det tidspunkt og den side, hvor fejlen er størst. */
export function worst(skin: Skin, id: string, m: Measure): Worst {
  let best: Worst = { frame: 0, side: 1, was: 0, now: 0, unit: '°' }
  let most = -1
  const wrong: Weights = { [id]: 1 }
  for (let frame = 0; frame < skin.frames; frame += 3) {
    const good = skin.marks(frame)
    const bad = skin.marks(frame, wrong)
    for (const side of [1, 0]) {
      const a = read(m, bad, good, side)
      const b = read(m, good, good, side)
      const d = Math.abs(a.value - b.value)
      if (d > most + 0.05) {
        most = d
        best = { frame, side, was: a.value, now: b.value, unit: a.unit }
      }
    }
  }
  return best
}
