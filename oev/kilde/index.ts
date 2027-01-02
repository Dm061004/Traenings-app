import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Library, type Asset, type Framing, type Header, type Sex } from './asset'
import { paintMuscles, paintSpot } from './paint'
import { read, worst, type Measure, type Worst } from './maal'
import { Skin, type Weights } from './skin'

export { Library, readClip } from './asset'
export type { ClipHeader, Framing, Header, RigHeader, Sex } from './asset'
export { Skin } from './skin'
export type { Weights } from './skin'

export interface Mistake {
  /** The form to show, for example "tempo". */
  id: string
  /** The part of the body to look at, for example "elbow". */
  region: string
}

export interface PlayerOptions {
  /** Address of the data folder. */
  data: string
  /** Colour of the working muscles. */
  accent?: THREE.ColorRepresentation
  /** Drejer langsomt af sig selv, når en øvelse åbnes. */
  turn?: boolean
  onFrame?: (frame: number) => void
  /** A click on the body: 1 is the first muscle, 0 is none. */
  onMuscle?: (muscle: number) => void
  /** Målet på kroppen i lærredets punkter, eller null når der ikke er noget at vise. */
  onMeasure?: (m: Drawn | null) => void
  /** Et tryk på kroppen under Find fejlen. */
  onGuess?: (right: boolean) => void
}

export interface Drawn {
  value: number
  unit: string
  lines: [number, number][][]
  arc: [number, number][]
}

const FOV = 6
const GOOD = 0x03d173
const BAD = 0xff2417
const STEEL = [0xd4dcde, 0xbac1c2]
const ease = (t: number) => t * t * (3 - 2 * t)
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

interface View {
  target: THREE.Vector3
  /** From the target to the camera, one unit long. */
  from: THREE.Vector3
  distance: number
}

interface Loaded {
  skin: Skin
  group: THREE.Group
  body: THREE.BufferGeometry
  props: [joint: number | null, object: THREE.Object3D][]
  parts: THREE.Mesh[]
  rigid: THREE.Mesh[]
}

/** Plays one exercise at a time in a canvas. */
export class ExercisePlayer {
  readonly library: Library
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  private readonly controls: OrbitControls
  private readonly size: ResizeObserver
  private readonly accent = new THREE.Color()
  private readonly skins = new Map<Sex, Promise<THREE.Texture>>()
  private loaded: Loaded | null = null
  private request: AbortController | null = null
  private raf = 0
  private last = 0
  private clock = 0
  private running = true
  private weights: Weights = { good: 1 }
  private change: { from: Weights; to: string; time: number } | null = null
  private move: { from: View; to: View; time: number } | null = null
  private home: View | null = null
  private spin: { at: (t: number) => View; time: number } | null = null
  private opacity: number[] = []
  private gone = false
  private tones: number[][] | null = null
  private mistake: Mistake | null = null
  private wrong = false
  private mix = 1
  private measure: (Measure & Worst) | null = null
  private settle = 0
  private quiz: Mistake | null = null
  speed = 1

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly options: PlayerOptions,
  ) {
    this.library = new Library(options.data.replace(/\/$/, ''))
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    this.accent.set(options.accent ?? 0xff5a4e)
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c3cf, 1.5))
    for (const [strength, ...at] of [[2.1, -2.5, 5, 3.5], [0.9, 2, 2, -3], [0.5, 1, 0, 2]]) {
      const light = new THREE.DirectionalLight(0xffffff, strength)
      light.position.set(at[0], at[1], at[2])
      this.scene.add(light)
    }
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enablePan = false
    this.controls.enableZoom = false
    this.controls.minPolarAngle = 0.32 * Math.PI
    this.controls.maxPolarAngle = 0.55 * Math.PI
    // Lodret træk ruller siden, vandret drejer figuren.
    canvas.style.touchAction = 'pan-y'
    this.controls.autoRotateSpeed = 1
    this.controls.addEventListener('start', () => {
      this.move = this.spin = null
      this.controls.autoRotate = false
    })
    this.controls.addEventListener('change', () => this.wake())
    this.size = new ResizeObserver(() => this.resize())
    this.size.observe(canvas)
    let down = [0, 0]
    canvas.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]))
    canvas.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) this.pick(e)
    })
  }

  /** Muskelgrupperne på figuren, man kan trykke på. */
  get names() {
    return this.loaded?.skin.clip.header.grupper ?? []
  }

  get playing() {
    return this.running
  }

  get frame() {
    return Math.floor(this.clock)
  }

  get frames() {
    return this.loaded?.skin.frames ?? 0
  }

  get fps() {
    return this.loaded?.skin.clip.header.fps ?? 30
  }

  /** `opacity` is the strength of each muscle of the clip, from 0 to 1. */
  async load(id: string, sex: Sex, opacity: number[] = []) {
    this.request?.abort()
    const request = (this.request = new AbortController())
    const clip = await this.library.clip(id, sex, request.signal)
    const { rig, prop, stationary, pieces = [], rigid = [] } = clip.header
    const [bones, moving, fixed, texture, ...machine] = await Promise.all([
      this.library.rig(rig),
      prop ? this.library.equipment(prop) : null,
      stationary ? this.library.equipment(stationary) : null,
      this.texture(sex),
      ...[...pieces.map(([name]) => name), ...rigid].map((name) => this.library.equipment(name)),
    ])
    if (request.signal.aborted || this.gone) return false
    const skin = new Skin(clip, bones)
    this.clear()

    const group = new THREE.Group()
    const body = new THREE.BufferGeometry()
    const count = skin.weld.length
    for (const [name, size] of [['position', 3], ['normal', 3], ['tone', 4]] as const) {
      body.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size))
    }
    body.setAttribute('uv', new THREE.BufferAttribute(bones.array('uv', Uint16Array), 2, true))
    body.setIndex(new THREE.BufferAttribute(skin.indices, 1))
    const figure = new THREE.Mesh(body, this.skinMaterial(texture))
    figure.frustumCulled = false
    group.add(figure)

    if (fixed) group.add(equipment(fixed))
    const props: Loaded['props'] = []
    if (moving) {
      const mesh = equipment(moving)
      const joints = skin.propJoints.length ? skin.propJoints : [null]
      joints.forEach((joint, i) => props.push([joint, i ? mesh.clone() : mesh]))
      group.add(...props.map(([, object]) => object))
    }
    const parts: THREE.Mesh[] = []
    for (const part of clip.header.parts ?? []) {
      const mesh = primitive(part)
      group.add(mesh)
      if (part.length === 4) parts.push(mesh)
      else stretch(mesh, part, 4)
    }
    machine.forEach((asset, i) => {
      const mesh = equipment(asset)
      if (i < pieces.length) place(mesh, pieces[i].slice(1) as number[], 0)
      group.add(mesh)
    })
    const turning = rigid.length ? (group.children.slice(-rigid.length) as THREE.Mesh[]) : []
    if (clip.header.water) group.add(surface(clip.header.water))
    if (clip.header.shadows && !clip.header.water) group.add(floor(clip.header.shadows))
    this.scene.add(group)
    this.loaded = { skin, group, body, props, parts, rigid: turning }

    this.clock = 0
    this.last = 0
    this.weights = { good: 1 }
    this.change = this.move = this.mistake = null
    this.wrong = false
    this.measure = this.quiz = null
    this.settle = 0
    this.opacity = opacity
    this.tones = null
    this.home = this.view(clip.header.camera)
    this.controls.autoRotate = Boolean(this.options.turn) && !still()
    this.look(this.home)
    this.draw()
    this.repaint()
    this.wake()
    return true
  }

  play() {
    this.running = true
    this.wake()
  }

  pause() {
    this.running = false
    this.wake()
  }

  seek(frame: number) {
    if (!this.frames) return
    this.clock = ((Math.round(frame) % this.frames) + this.frames) % this.frames
    this.draw()
    this.wake()
  }

  /** Én farve pr. muskel [farve, styrke 0-1] på figuren, man kan trykke på. */
  colour(tones: [THREE.ColorRepresentation, number][]) {
    this.tones = tones.map(([c, a]) => [...new THREE.Color(c).toArray(), a])
    this.repaint()
    this.wake()
  }

  /** Drej roligt til en vinkel: 0 er forfra, 180 bagfra. */
  turnTo(degrees: number) {
    if (!this.home) return
    this.controls.autoRotate = false
    const a = THREE.MathUtils.degToRad(degrees)
    const now = this.camera.position.clone().sub(this.controls.target)
    const start = Math.atan2(now.x, now.z)
    const y = this.home.from.y
    const flat = Math.sqrt(1 - y * y)
    let d = (a - start) % (2 * Math.PI)
    if (d > Math.PI) d -= 2 * Math.PI
    if (d < -Math.PI) d += 2 * Math.PI
    const at = (t: number): View => ({ ...this.home!, from: new THREE.Vector3(Math.sin(start + d * t) * flat, y, Math.cos(start + d * t) * flat) })
    this.spin = { at, time: 0 }
    if (still()) { this.look(at(1)); this.spin = null }
    this.wake()
  }

  /** Move to a mistake and mark its place. `wrong` picks the mistake or the good form. */
  compare(mistake: Mistake | null, wrong = true) {
    if (!this.loaded) return
    const place = mistake?.id !== this.mistake?.id
    this.measure = this.quiz = null
    this.mistake = mistake
    this.wrong = Boolean(mistake) && wrong
    this.mix = this.wrong ? 0 : 1
    const to = this.wrong ? mistake!.id : 'good'
    if (still()) {
      this.change = null
      this.weights = { [to]: 1 }
      this.draw()
    } else if (this.weights[to] !== 1) {
      this.change = { from: { ...this.weights }, to, time: 0 }
    } else {
      this.change = null
    }
    if (place) {
      const guide = mistake && this.loaded.skin.clip.header.guides?.[mistake.id]
      const view = guide ? this.view(guide) : this.home
      if (view) this.go(view)
    }
    this.repaint()
    this.wake()
  }

  /** Mål den valgte fejl. Svarer med tallene for forkert og rigtigt, hvor forskellen er størst. */
  measureBy(m: Measure | null) {
    this.measure = null
    if (m && this.loaded && this.mistake) {
      this.measure = { ...m, ...worst(this.loaded.skin, this.mistake.id, m) }
      this.settle = 1.2
    }
    this.wake()
    return this.measure as Worst | null
  }

  /** Find fejlen: vis en fejl uden at røbe hvor. Et tryk på kroppen svarer i onGuess. */
  ask(mistake: Mistake) {
    if (!this.loaded || !this.home) return
    this.compare(null)
    this.change = this.move = null
    this.quiz = mistake
    this.controls.autoRotate = false
    this.weights = { [mistake.id]: 1 }
    const from = this.loaded.skin.clip.header.guides?.[mistake.id]?.from
    this.draw()
    // Kun kroppen i billedet, ikke hele maskinen, så den er stor nok at trykke på.
    const ball = new THREE.Box3().setFromArray(this.loaded.skin.points).getBoundingSphere(new THREE.Sphere())
    const size = Math.max(1.5, ball.radius * 2.15)
    const close = this.view({ center: ball.center.toArray(), from: from ?? this.home.from.toArray(), height: size, width: size } as Framing)
    this.look(close.distance < this.home.distance ? close : { ...this.home, from: close.from })
    this.repaint()
    this.wake()
  }

  /** Mellem fejlen (0) og den rigtige udførelse (1). */
  blend(t: number) {
    if (!this.mistake) return
    this.change = null
    this.mix = Math.min(1, Math.max(0, t))
    if (this.measure) this.settle = 1.2
    this.wrong = this.mix < 1
    this.weights = this.mix === 1 ? { good: 1 } : this.mix === 0 ? { [this.mistake.id]: 1 } : { [this.mistake.id]: 1 - this.mix, good: this.mix }
    this.draw()
    this.repaint()
    this.wake()
  }

  dispose() {
    this.gone = true
    this.request?.abort()
    cancelAnimationFrame(this.raf)
    this.size.disconnect()
    this.controls.dispose()
    this.clear()
    for (const skin of this.skins.values()) void skin.then((t) => t.dispose())
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  private clear() {
    if (!this.loaded) return
    this.scene.remove(this.loaded.group)
    this.loaded.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      for (const material of [object.material].flat() as THREE.Material[]) {
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose()
        material.dispose()
      }
    })
    this.loaded = null
  }

  private texture(sex: Sex) {
    let skin = this.skins.get(sex)
    if (!skin) {
      skin = new THREE.TextureLoader().loadAsync(this.library.skin(sex)).then((texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        // The rigs count v from the top of the picture.
        texture.flipY = false
        texture.needsUpdate = true
        texture.anisotropy = 4
        return texture
      })
      skin.catch(() => this.skins.delete(sex))
      this.skins.set(sex, skin)
    }
    return skin
  }

  private skinMaterial(map: THREE.Texture) {
    const material = new THREE.MeshStandardMaterial({ map, color: 0xcad5e1, roughness: 0.6, side: THREE.DoubleSide })
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 tone;\nvarying vec4 vTone;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = tone;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec4 vTone;',
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          // Skygge og fibre fra billedet bevares i musklens farve.
          float mark = smoothstep(0.0, 1.0, clamp(vTone.a, 0.0, 1.0));
          float fiber = clamp(dot(diffuseColor.rgb, vec3(0.333)) / 0.42, 0.45, 1.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, vTone.rgb / max(vTone.a, 0.001) * fiber, 0.92 * mark);`,
        )
    }
    return material
  }

  private repaint() {
    if (!this.loaded) return
    const { skin, body } = this.loaded
    const radius = this.mistake && skin.clip.header.guides?.[this.mistake.id]?.radius
    const spot = this.mistake && radius ? paintSpot(skin, this.mistake.region, radius) : null
    const tone = body.getAttribute('tone') as THREE.BufferAttribute
    if (spot) {
      const c = new THREE.Color(BAD).lerp(new THREE.Color(GOOD), this.mix)
      skin.weld.forEach((id, i) => {
        const a = Math.min(1, 1.2 * spot[id])
        tone.setXYZW(i, c.r * a, c.g * a, c.b * a, a)
      })
    } else {
      const { r, g, b } = this.accent
      const w = paintMuscles(skin, this.tones ?? this.opacity.map((o) => [r, g, b, this.quiz ? 0 : 0.35 + 0.65 * o]), this.tones ? 2 : 5)
      skin.weld.forEach((id, i) => tone.setXYZW(i, w[4 * id], w[4 * id + 1], w[4 * id + 2], w[4 * id + 3]))
    }
    tone.needsUpdate = true
  }

  private draw() {
    if (!this.loaded) return
    const { skin, body, props, parts, rigid } = this.loaded
    skin.pose(this.frame, this.weights)
    const position = body.getAttribute('position').array as Float32Array
    const normal = body.getAttribute('normal').array as Float32Array
    for (let i = 0; i < skin.weld.length; i++) {
      const k = 3 * skin.weld[i]
      for (let c = 0; c < 3; c++) {
        position[3 * i + c] = skin.points[k + c]
        normal[3 * i + c] = skin.normals[k + c]
      }
    }
    body.getAttribute('position').needsUpdate = true
    body.getAttribute('normal').needsUpdate = true
    for (const [joint, object] of props) {
      if (joint === null) object.position.copy(skin.bar)
      else skin.hold(joint, object.position, object.quaternion)
    }
    parts.forEach((part, i) => stretch(part, skin.ends, 6 * i))
    rigid.forEach((part, i) => place(part, skin.places, 7 * i))
    this.options.onFrame?.(this.frame)
  }

  private wake() {
    this.raf ||= requestAnimationFrame((time) => this.tick(time))
  }

  private tick(time: number) {
    this.raf = 0
    // A tab in the background must not jump ahead when it comes back.
    const dt = Math.min(1 / 12, this.last ? (time - this.last) / 1000 : 0)
    this.last = time
    let stale = false
    if (this.loaded) {
      if (this.change) {
        const change = this.change
        change.time += dt
        const t = Math.min(1, change.time / 0.6)
        this.weights = Object.fromEntries(Object.entries(change.from).map(([k, w]) => [k, w * (1 - ease(t))]))
        this.weights[change.to] = (this.weights[change.to] ?? 0) + ease(t)
        if (t === 1) {
          this.weights = { [change.to]: 1 }
          this.change = null
        }
        stale = true
      }
      if (this.move) {
        const move = this.move
        move.time += dt
        const t = ease(Math.min(1, move.time / 0.44))
        this.look({
          target: move.from.target.clone().lerp(move.to.target, t),
          from: move.from.from.clone().lerp(move.to.from, t).normalize(),
          distance: move.from.distance + (move.to.distance - move.from.distance) * t,
        })
        if (t === 1) this.move = null
      }
      if (this.spin) {
        this.spin.time += dt
        const t = Math.min(1, this.spin.time / 0.5)
        this.look(this.spin.at(ease(t)))
        if (t === 1) this.spin = null
      }
      if (this.running) {
        const before = this.frame
        const rush = this.loaded.skin.rushes ? (this.weights.tempo ?? 0) : 0
        if (this.settle > 0 && this.measure) {
          // Bliv et øjeblik dér, hvor fejlen ses bedst.
          this.settle -= dt
          let way = (this.measure.frame - this.clock + this.frames) % this.frames
          if (way > this.frames / 2) way -= this.frames
          this.clock = (this.clock + way * (1 - Math.exp(-dt * 8)) + this.frames) % this.frames
        } else this.clock = (this.clock + dt * this.fps * this.speed * (1 + rush)) % this.frames
        stale ||= before !== this.frame
      }
      if (stale) this.draw()
      if (this.running && !this.mistake && !this.move && !this.spin) this.controls.update(dt)
    }
    this.renderer.render(this.scene, this.camera)
    this.report()
    if (this.loaded && (this.running || this.change || this.move || this.spin)) this.wake()
    else this.last = 0
  }

  private report() {
    const tell = this.options.onMeasure
    if (!tell) return
    const m = this.measure
    if (!m || !this.loaded || this.move) return tell(null)
    const { skin } = this.loaded
    const good = skin.marks(this.frame)
    const r = read(m, skin.marks(this.frame, this.weights), good, m.side)
    if ((m.kind === 'off' || m.kind === 'neck') && r.value < 0.12 * m.was) return tell(null)
    const { clientWidth: w, clientHeight: h } = this.canvas
    const flat = (p: THREE.Vector3): [number, number] => {
      const q = p.clone().project(this.camera)
      return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h]
    }
    tell({ value: r.value, unit: r.unit, lines: r.lines.map((l) => l.map(flat)), arc: r.arc.map(flat) })
  }

  private view({ center, from, height, width }: Framing): View {
    const tall = Math.max(height, width / this.camera.aspect)
    return {
      target: new THREE.Vector3(...center),
      from: new THREE.Vector3(...from).normalize(),
      distance: tall / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))),
    }
  }

  private look({ target, from, distance }: View) {
    this.controls.target.copy(target)
    this.camera.position.copy(target).addScaledVector(from, distance)
    this.camera.lookAt(target)
  }

  private go(to: View) {
    if (still()) return this.look(to)
    const from = this.camera.position.clone().sub(this.controls.target)
    const distance = from.length()
    this.move = { from: { target: this.controls.target.clone(), from: from.normalize(), distance }, to, time: 0 }
  }

  private resize() {
    const { clientWidth, clientHeight } = this.canvas
    if (!clientWidth || !clientHeight) return
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.camera.aspect = clientWidth / clientHeight
    this.camera.updateProjectionMatrix()
    const header = this.loaded?.skin.clip.header
    if (header) {
      this.home = this.view(header.camera)
      const guide = this.mistake && header.guides?.[this.mistake.id]
      this.move = null
      this.look(guide ? this.view(guide) : this.home)
    }
    this.wake()
  }

  private pick(event: PointerEvent) {
    if (!this.loaded || !(this.options.onMuscle || this.quiz)) return
    const box = this.canvas.getBoundingClientRect()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(
      new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2),
      this.camera,
    )
    const { points, triangles, clip } = this.loaded.skin
    const [a, b, c, hit] = [0, 0, 0, 0].map(() => new THREE.Vector3())
    let nearest = Infinity
    let muscle = 0
    let touched = -1
    let start = 0
    clip.header.counts.forEach((size, group) => {
      for (let i = start; i < start + size; i += 3) {
        a.fromArray(points, 3 * triangles[i])
        b.fromArray(points, 3 * triangles[i + 1])
        c.fromArray(points, 3 * triangles[i + 2])
        if (!ray.ray.intersectTriangle(a, b, c, false, hit)) continue
        const distance = hit.distanceTo(ray.ray.origin)
        if (distance < nearest) {
          nearest = distance
          muscle = group
          touched = triangles[i]
        }
      }
      start += size
    })
    if (this.quiz) {
      if (touched < 0) return
      const near = paintSpot(this.loaded.skin, this.quiz.region, 0.2)
      this.options.onGuess?.(Boolean(near && near[touched] > 0))
      return
    }
    this.options.onMuscle?.(muscle)
  }
}

function equipment(asset: Asset<Header>) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(asset.floats('positions'), 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(asset.floats('normals'), 3))
  geometry.setIndex(new THREE.BufferAttribute(asset.array('indices', Uint16Array), 1))
  let start = 0
  const materials = asset.header.colors.map((color, i) => {
    geometry.addGroup(start, asset.header.counts[i], i)
    start += asset.header.counts[i]
    return new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })
  })
  return new THREE.Mesh(geometry, materials)
}

/** Benches, bands and machines are made of cylinders, boxes and balls. */
function primitive([shape, width, depth, color]: number[]) {
  const geometry =
    shape === 0 ? new THREE.CylinderGeometry(0.5, 0.5, 1, 24) : shape === 1 ? new THREE.BoxGeometry() : new THREE.SphereGeometry(0.5, 24, 16)
  const roughness = STEEL.includes(color) ? 0.35 : 0.72
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness }))
  mesh.scale.set(width, 1, depth)
  return mesh
}

const up = new THREE.Vector3(0, 1, 0)
const head = new THREE.Vector3()
const tail = new THREE.Vector3()

function stretch(mesh: THREE.Mesh, ends: ArrayLike<number>, at: number) {
  tail.set(ends[at], ends[at + 1], ends[at + 2])
  head.set(ends[at + 3], ends[at + 4], ends[at + 5])
  const length = tail.distanceTo(head)
  mesh.visible = length > 0.0001
  if (!mesh.visible) return
  mesh.position.lerpVectors(tail, head, 0.5)
  mesh.scale.y = length
  mesh.quaternion.setFromUnitVectors(up, head.sub(tail).divideScalar(length))
}

function place(mesh: THREE.Mesh, at: ArrayLike<number>, i: number) {
  mesh.position.set(at[i], at[i + 1], at[i + 2])
  mesh.quaternion.set(at[i + 3], at[i + 4], at[i + 5], at[i + 6]).normalize()
}

/** The surface of a pool: see-through, so the body stays visible above and below it. */
function surface(height: number) {
  const water = new THREE.MeshStandardMaterial({ color: 0x4aa3d8, roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.3), water)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = height
  mesh.renderOrder = 5
  return mesh
}

function floor(spots: [number, number, number, number][]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  for (const [x, z, radius, opacity] of spots) {
    const [cx, cy, r] = [(x + 1.25) * 204.8, (z + 1.25) * 204.8, radius * 204.8]
    const fade = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    fade.addColorStop(0, `rgba(0, 0, 0, ${opacity})`)
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 512, 512)
  }
  const map = new THREE.CanvasTexture(canvas)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 2.5),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}
