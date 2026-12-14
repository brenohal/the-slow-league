/**
 * The 3D stage. This module is loaded lazily, so three.js and everything below
 * it stays out of the first load.
 *
 * Positions come from the same clock as the flat lanes. The frame builder also
 * takes a 60 ms speed sample, which is what tells a snail that it is moving —
 * and the animation, not the race, is the only thing that reads it.
 */

import * as THREE from 'three'
import { COURSE_CM, RACE_MS, progressAt, type Heat } from '../engine/race'
import { tickAt, type Tick } from '../engine/clock'
import { snapshotFor } from '../lib/liveStore'
import type { Camera } from '../lib/prefs'
import { lookFor, type SnailLook } from './params'
import {
  FPS_SAMPLE_MS,
  FOLLOW_MIN_SPAN,
  followWindow,
  gaitStepSeconds,
  motionFor,
  pickTap,
  restGait,
  stepGait,
  type Gait,
} from './logic'

const LANE_PITCH = 3
const LANE_SPAN = LANE_PITCH * 11
const FOV = 30
const ELEV_BROADCAST = 0.99
const ELEV_TRACKSIDE = 0.26
const SPEED_SAMPLE_S = 0.06

export interface StageOptions {
  heat: Heat
  camera: Camera
  getSelectedId: () => string
  onBack: (id: string) => void
  onFps?: (frames: number, elapsedMs: number) => void
  onFatal?: () => void
  /** The first snail to the leaf during this visit, for the photo finish. */
  onFirstFinish?: (id: string, time: number) => void
}

export interface StageHandle {
  destroy: () => void
  setCamera: (camera: Camera) => void
}

interface Shared {
  body: THREE.BufferGeometry
  shell: THREE.BufferGeometry
  spire: THREE.BufferGeometry
  stalk: THREE.BufferGeometry
  eye: THREE.BufferGeometry
  shadow: THREE.BufferGeometry
  trail: THREE.BufferGeometry
  ring: THREE.BufferGeometry
  shadowMat: THREE.MeshBasicMaterial
  trailMat: THREE.MeshBasicMaterial
  ink: THREE.MeshLambertMaterial
  red: THREE.MeshLambertMaterial
  leaf: THREE.MeshLambertMaterial
}

interface Rig {
  look: SnailLook
  group: THREE.Group
  body: THREE.Mesh
  shell: THREE.Group
  bodyBaseY: number
  shellBaseX: number
  shellBaseY: number
  stalks: THREE.Group[]
  shadow: THREE.Mesh
  trail: THREE.Mesh
  ring: THREE.Mesh
  /** The gait lives on the rig: a phase that accumulates, and a pose that eases. */
  gait: Gait
  z: number
}

/** A soft round shadow, drawn once and shared by all twelve. */
function radialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 31)
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)')
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.35)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function brickTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#efe8da'
  ctx.fillRect(0, 0, 256, 128)
  ctx.strokeStyle = 'rgba(23,20,15,0.07)'
  ctx.lineWidth = 1
  for (let y = 0; y <= 128; y += 16) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(256, y)
    ctx.stroke()
  }
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 ? 32 : 0
    for (let x = offset; x <= 256; x += 64) {
      ctx.beginPath()
      ctx.moveTo(x, row * 16)
      ctx.lineTo(x, row * 16 + 16)
      ctx.stroke()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(6, 2)
  return texture
}

/** The banding around a shell: growth rings, printed rather than modelled. */
function bandTexture(look: SnailLook): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = look.shell
  ctx.fillRect(0, 0, 8, 128)
  ctx.fillStyle = look.band
  const unit = 128 / (look.bands * 2)
  for (let i = 0; i < look.bands; i++) {
    ctx.fillRect(0, i * unit * 2 + unit * 0.3, 8, unit * 0.5)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  return texture
}

function labelSprite(text: string, size: number): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#3b352c'
  ctx.font = '600 70px Georgia, "Times New Roman", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 68)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(size, size / 2, 1)
  return sprite
}

function createShared(): Shared {
  const body = new THREE.CapsuleGeometry(0.5, 2, 4, 10)
  body.rotateZ(Math.PI / 2)
  const shadow = new THREE.PlaneGeometry(1, 1)
  shadow.rotateX(-Math.PI / 2)
  const trail = new THREE.PlaneGeometry(1, 1)
  trail.rotateX(-Math.PI / 2)
  const ring = new THREE.RingGeometry(0.82, 0.98, 32)
  ring.rotateX(-Math.PI / 2)

  return {
    body,
    shell: new THREE.SphereGeometry(1, 16, 12),
    spire: new THREE.ConeGeometry(0.5, 1, 10),
    stalk: new THREE.CylinderGeometry(0.055, 0.085, 1, 5),
    eye: new THREE.SphereGeometry(0.12, 6, 4),
    shadow,
    trail,
    ring,
    shadowMat: new THREE.MeshBasicMaterial({
      map: radialTexture(),
      color: 0x2a241c,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    trailMat: new THREE.MeshBasicMaterial({
      color: 0xb03a22,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    ink: new THREE.MeshLambertMaterial({ color: 0x2f2a23 }),
    red: new THREE.MeshLambertMaterial({ color: 0xb03a22 }),
    leaf: new THREE.MeshLambertMaterial({ color: 0x6d6b3f }),
  }
}

/** The small thing that tells one snail from another across the wall. */
function addAccessory(look: SnailLook, shellGroup: THREE.Group, shared: Shared) {
  const s = look.scale
  const top = look.shellSize[1] * s
  const add = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z)
    shellGroup.add(mesh)
  }

  switch (look.accessory) {
    case 'hat': {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 0.05 * s, 16), shared.ink)
      add(brim, 0, top * 0.98, 0)
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.34 * s, 0.32 * s, 16), shared.ink)
      add(crown, 0, top * 0.98 + 0.18 * s, 0)
      break
    }
    case 'pebble': {
      const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 * s, 0), shared.ink)
      stone.rotation.set(0.4, 0.8, 0.2)
      add(stone, 0.12 * s, top * 0.96, 0.06 * s)
      break
    }
    case 'ribbon': {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.42 * s, 0.05 * s, 6, 20), shared.red)
      band.rotation.x = Math.PI / 2.1
      add(band, 0, top * 0.42, 0)
      break
    }
    case 'sprout': {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.04 * s, 0.34 * s, 5), shared.leaf)
      add(stem, 0, top * 1.12, 0)
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 7, 5), shared.leaf)
      leaf.scale.set(1.7, 0.35, 1)
      add(leaf, 0.14 * s, top * 1.24, 0)
      break
    }
    case 'scar': {
      const scar = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.05 * s, 0.06 * s), shared.ink)
      scar.rotation.z = 0.5
      add(scar, 0.18 * s, top * 0.55, look.shellSize[2] * s * 0.86)
      break
    }
    case 'clip': {
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 0.26 * s, 0.05 * s), shared.red)
      clip.rotation.z = 0.25
      add(clip, 0.24 * s, top * 0.62, look.shellSize[2] * s * 0.9)
      break
    }
    case 'knot': {
      const knot = new THREE.Mesh(new THREE.TorusGeometry(0.14 * s, 0.035 * s, 5, 12), shared.red)
      knot.rotation.x = Math.PI / 2
      add(knot, 0.4 * s, -0.2 * s, 0)
      break
    }
    case 'none':
      break
  }
}

function makeRig(look: SnailLook, lane: number, shared: Shared): Rig {
  // A little larger than life, so a snail still reads as a character at the
  // whole-course framing. The lanes have the room for it.
  const size = look.scale * 1.24
  const group = new THREE.Group()

  const bodyMaterial = new THREE.MeshLambertMaterial({ color: look.body })
  const body = new THREE.Mesh(shared.body, bodyMaterial)
  const bodyBaseY = 0.44 * size
  body.position.y = bodyBaseY
  body.scale.set(1.22 * size, 0.68 * size, 0.84 * size)
  group.add(body)

  // Lambert, not standard: one pass of cheap shading leaves the frame budget
  // for twelve characters on a phone.
  const shellGroup = new THREE.Group()
  const shellBaseX = -0.22 * size
  const shellBaseY = 1.2 * size
  shellGroup.position.set(shellBaseX, shellBaseY, 0)
  shellGroup.rotation.z = 0.12

  const shellMaterial = new THREE.MeshLambertMaterial({ map: bandTexture(look) })
  const shellMesh = new THREE.Mesh(shared.shell, shellMaterial)
  shellMesh.scale.set(
    look.shellSize[0] * size,
    look.shellSize[1] * size,
    look.shellSize[2] * size,
  )
  shellGroup.add(shellMesh)

  if (look.spire > 0) {
    const spire = new THREE.Mesh(shared.spire, shellMaterial)
    spire.scale.set(0.78 * size, look.spire * size, 0.78 * size)
    spire.position.y = look.shellSize[1] * size * 0.74
    spire.rotation.z = -0.28
    shellGroup.add(spire)
  }

  addAccessory(look, shellGroup, shared)
  group.add(shellGroup)

  const stalks: THREE.Group[] = []
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1
    const stalk = new THREE.Group()
    stalk.position.set(1.42 * size, 0.78 * size, side * 0.2 * size)
    const stem = new THREE.Mesh(shared.stalk, bodyMaterial)
    stem.position.y = 0.6 * size
    stem.scale.set(1.15 * size, 1.25 * size, 1.15 * size)
    stalk.add(stem)
    const eye = new THREE.Mesh(shared.eye, shared.ink)
    eye.position.y = 1.22 * size
    eye.scale.setScalar(1.2 * size)
    stalk.add(eye)
    group.add(stalk)
    stalks.push(stalk)
  }

  const shadow = new THREE.Mesh(shared.shadow, shared.shadowMat)
  shadow.scale.set(3.4 * size, 1, 2.1 * size)
  shadow.position.y = 0.012

  const trail = new THREE.Mesh(shared.trail, shared.trailMat)
  trail.scale.set(0.001, 1, 0.2)
  trail.position.y = 0.02

  const ring = new THREE.Mesh(shared.ring, shared.red)
  ring.visible = false
  ring.position.y = 0.03

  return {
    look,
    group,
    body,
    shell: shellGroup,
    bodyBaseY,
    shellBaseX,
    shellBaseY,
    stalks,
    shadow,
    trail,
    ring,
    gait: restGait(),
    z: (lane - 1) * LANE_PITCH - LANE_SPAN / 2,
  }
}

/** Distance at which a span and the depth of twelve lanes both fit. */
function fitDistance(camera: THREE.PerspectiveCamera, span: number, elev: number): number {
  const fovY = (camera.fov * Math.PI) / 180
  const fovX = 2 * Math.atan(Math.tan(fovY / 2) * camera.aspect)
  const distX = span / 2 / Math.tan(fovX / 2)
  // A little extra depth room: the front lane must not sit on the bottom edge,
  // and the ruler on the wall must not be cut by the top one.
  const depth = LANE_SPAN * Math.sin(elev) + 6
  const distY = (depth / 2 / Math.tan(fovY / 2)) * 1.3
  return Math.max(16, Math.max(distX, distY) * 1.02)
}

export function mountStage(host: HTMLElement, options: StageOptions): StageHandle {
  const shared = createShared()
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 600)

  // No MSAA: the canvas is already drawn above one pixel to the CSS pixel, and
  // multisampling is the first thing to cost a phone its frame rate.
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const canvas = renderer.domElement
  canvas.className = 'stage3d__canvas'
  canvas.setAttribute('aria-hidden', 'true')
  host.appendChild(canvas)

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(0xfffdf7, 0xcfc6b4, 2.1))
  const key = new THREE.DirectionalLight(0xfffaf0, 2.4)
  key.position.set(30, 60, 42)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xe6ecf2, 0.4)
  fill.position.set(-50, 24, -30)
  scene.add(fill)

  // ---------- the wall, the ground, the lanes ----------
  const wallTexture = brickTexture()
  const wallZ = -LANE_SPAN / 2 - 4
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 12),
    new THREE.MeshBasicMaterial({ map: wallTexture, color: 0xe4dbcb }),
  )
  wall.position.set(50, 6, wallZ)
  scene.add(wall)

  // Coping stone at the top of the wall, and its shadow on the ground.
  const coping = new THREE.Mesh(
    new THREE.BoxGeometry(160, 0.6, 0.9),
    new THREE.MeshBasicMaterial({ color: 0x3b352c, transparent: true, opacity: 0.16 }),
  )
  coping.position.set(50, 12, wallZ + 0.3)
  scene.add(coping)
  const wallShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 3.2),
    new THREE.MeshBasicMaterial({ color: 0x3b352c, transparent: true, opacity: 0.09 }),
  )
  wallShadow.rotation.x = -Math.PI / 2
  wallShadow.position.set(50, 0.018, wallZ + 2.1)
  scene.add(wallShadow)

  // No ground plane: the paper gradient behind the canvas is the ground, and a
  // full-screen lit plane is the first thing a phone without a GPU cannot pay
  // for. The lanes, bands and shadows carry the floor.

  // Every other lane is a shade darker, so twelve lanes read as twelve lanes
  // and not as one pale field with snails on it.
  //
  // The rules, the bands and the ruler are instanced: one draw call each
  // instead of forty. A phone spends its frame budget on draw calls long
  // before it runs out of triangles.
  const matrix = new THREE.Matrix4()
  const at = (x: number, y: number, z: number) => matrix.makeTranslation(x, y, z)

  const bandGeometry = new THREE.PlaneGeometry(160, LANE_PITCH * 0.94)
  bandGeometry.rotateX(-Math.PI / 2)
  const bandMaterial = new THREE.MeshBasicMaterial({
    color: 0xe4dbc9,
    transparent: true,
    opacity: 0.55,
  })
  const bands = new THREE.InstancedMesh(bandGeometry, bandMaterial, 6)
  let bandIndex = 0
  for (let i = 1; i < 12; i += 2) {
    bands.setMatrixAt(bandIndex++, at(50, 0.008, (i - 1) * LANE_PITCH - LANE_SPAN / 2))
  }
  bands.instanceMatrix.needsUpdate = true
  bands.frustumCulled = false
  scene.add(bands)

  const laneGeometry = new THREE.BoxGeometry(150, 0.02, 0.07)
  const laneMaterial = new THREE.MeshBasicMaterial({
    color: 0x3b352c,
    transparent: true,
    opacity: 0.2,
  })
  const laneLines = new THREE.InstancedMesh(laneGeometry, laneMaterial, 13)
  for (let i = 0; i <= 12; i++) {
    laneLines.setMatrixAt(i, at(50, 0.015, -LANE_SPAN / 2 - LANE_PITCH / 2 + i * LANE_PITCH))
  }
  laneLines.instanceMatrix.needsUpdate = true
  laneLines.frustumCulled = false
  scene.add(laneLines)

  // Ruler: a tick every five centimetres, a long one every twenty-five.
  const tickGeometry = new THREE.BoxGeometry(0.09, 0.02, 0.7)
  const longTickGeometry = new THREE.BoxGeometry(0.14, 0.02, 1.2)
  const tickMaterial = new THREE.MeshBasicMaterial({
    color: 0x3b352c,
    transparent: true,
    opacity: 0.5,
  })
  // The scale sits at the back of the wall, under the top lane, where a close
  // camera can always see it. A near ruler falls off the bottom of a phone.
  const rulerZ = -LANE_SPAN / 2 - 2.8
  const longTicks = new THREE.InstancedMesh(longTickGeometry, tickMaterial, 5)
  const shortTicks = new THREE.InstancedMesh(tickGeometry, tickMaterial, 16)
  let longIndex = 0
  let shortIndex = 0
  for (let cm = 0; cm <= 100; cm += 5) {
    const long = cm % 25 === 0
    if (long) longTicks.setMatrixAt(longIndex++, at(cm, 0.02, rulerZ))
    else shortTicks.setMatrixAt(shortIndex++, at(cm, 0.02, rulerZ))
  }
  longTicks.instanceMatrix.needsUpdate = true
  shortTicks.instanceMatrix.needsUpdate = true
  longTicks.frustumCulled = false
  shortTicks.frustumCulled = false
  scene.add(longTicks, shortTicks)
  // The numbers sit low on the wall, just above the top lane. Higher up they
  // fall outside a phone's frame, and a ruler that is cut is not a ruler.
  for (const mark of [0, 25, 50, 75, 100]) {
    const label = labelSprite(String(mark), 4.2)
    label.position.set(mark, 1.15, rulerZ - 0.6)
    scene.add(label)
  }

  // The finish: a dashed vermilion stripe, and the leaf beyond it.
  const finishCanvas = document.createElement('canvas')
  finishCanvas.width = 16
  finishCanvas.height = 64
  const finishCtx = finishCanvas.getContext('2d')!
  finishCtx.fillStyle = '#b03a22'
  for (let i = 0; i < 4; i++) finishCtx.fillRect(0, i * 16 + 3, 16, 10)
  const finishTexture = new THREE.CanvasTexture(finishCanvas)
  finishTexture.colorSpace = THREE.SRGBColorSpace
  finishTexture.wrapT = THREE.RepeatWrapping
  finishTexture.repeat.set(1, 9)
  // The finish stands up: a vertical band at one hundred centimetres that turns
  // to face the camera every frame. Flat on the ground it drew as a long
  // diagonal that ran off the track and into the sand on a wide screen.
  const finish = new THREE.Mesh(
    new THREE.PlaneGeometry(0.8, 4.2),
    new THREE.MeshBasicMaterial({
      map: finishTexture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  )
  finish.position.set(100, 2.1, 0)
  scene.add(finish)

  // The start stands up as well. Laid flat it drew as a dark diagonal that
  // leaned out of the left edge of the stage.
  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 2.2),
    new THREE.MeshBasicMaterial({
      color: 0x17140f,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  )
  startLine.position.set(0, 1.1, 0)
  scene.add(startLine)

  // A lettuce, in three leaves: enough to read as the prize at this size.
  const leafGroup = new THREE.Group()
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 7), shared.leaf)
    blade.scale.set(1.5, 0.36, 1.15)
    blade.position.set((i - 1) * 1.4, 0.9 + (i === 1 ? 0.35 : 0), (i - 1) * 0.6)
    blade.rotation.y = i * 0.9
    blade.rotation.z = (i - 1) * 0.24
    leafGroup.add(blade)
  }
  leafGroup.position.set(104, 0, 0)
  scene.add(leafGroup)

  // ---------- the field ----------
  const rigs = new Map<string, Rig>()
  for (const run of options.heat.runs) {
    const rig = makeRig(lookFor(run.snail.id), run.lane, shared)
    rigs.set(run.snail.id, rig)
    scene.add(rig.group, rig.shadow, rig.trail, rig.ring)
  }

  // A pennant on the leader, because a broadcast always marks the leader.
  const flag = new THREE.Group()
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), shared.ink)
  pole.position.y = 1.6
  flag.add(pole)
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), shared.red)
  cloth.position.set(0.75, 3.05, 0)
  cloth.material.side = THREE.DoubleSide
  flag.add(cloth)
  scene.add(flag)

  // ---------- state ----------
  let view: Camera = options.camera
  let centre = 50
  let span = 108
  let elev = ELEV_BROADCAST
  let frames = 0
  let gateStart = 0
  let gateDone = false
  let firstReported = options.heat.runs.some(
    (run) => Math.min(Date.now() - options.heat.startsAt, RACE_MS) / 1000 >= run.finishTime,
  )
  let destroyed = false
  let raf = 0
  /** The tick time of the last drawn frame, for the gait's dt. */
  let lastTickNow = 0
  /** The heat the rigs are walking for. A new one starts a new gait. */
  let heatBucket = options.heat.bucket

  const projected: { id: string; x: number; y: number }[] = []
  const vector = new THREE.Vector3()

  const resize = () => {
    const width = host.clientWidth
    const height = host.clientHeight
    if (!width || !height) return
    const dpr = Math.min(window.devicePixelRatio || 1, width < 720 ? 1.5 : 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const draw = (tick: Tick, now: number) => {
    const snap = snapshotFor(options.heat, tick)
    const secs = snap.secs
    const selected = options.getSelectedId()

    // A new heat starts every snail from rest. The page usually rebuilds the
    // stage for a new heat; this covers a heat that rolls over underneath one.
    if (tick.bucket !== heatBucket) {
      heatBucket = tick.bucket
      for (const rig of rigs.values()) rig.gait = restGait()
    }

    // The gait advances by frame time, not by the race clock, and a long gap —
    // a hidden tab, a stall — is capped so the field does not sprint on resume.
    const dt = gaitStepSeconds(lastTickNow, tick.now)
    lastTickNow = tick.now

    let leaderId = snap.order[0]?.id ?? ''
    let leaderX = 50
    let leaderLane = 0

    projected.length = 0

    for (const run of options.heat.runs) {
      const rig = rigs.get(run.snail.id)
      if (!rig) continue
      const row = snap.byId.get(run.snail.id)
      const progress = row?.progress ?? 0
      const earlier = progressAt(run.profile, Math.max(0, secs - SPEED_SAMPLE_S))
      const speed = Math.max(0, ((progress - earlier) * COURSE_CM) / SPEED_SAMPLE_S)
      const motion = motionFor({
        rank: row?.rank ?? 12,
        speed,
        personality: rig.look,
      })

      // The phase accumulates on the rig, so the cadence may change under it
      // without moving the pose. It stops when the snail has nowhere to go: a
      // snail at the leaf does not walk on the spot.
      const travelling = tick.phase === 'live' && progress < 1
      rig.gait = stepGait(rig.gait, motion, travelling ? motion.cadence : 0, dt)
      const gait = rig.gait
      const step = gait.phase + rig.look.phase
      const x = progress * COURSE_CM
      const sway = Math.sin(step * 0.52) * rig.look.wobble * 0.14

      rig.group.position.set(x, gait.lift + Math.sin(step) * rig.look.bob * 0.03, rig.z + sway)
      rig.group.rotation.z = gait.head
      rig.group.rotation.x = Math.sin(step * 0.52 + 0.6) * rig.look.wobble * 0.06

      // Breathing, and the foot ripple that moves the whole body.
      const breathe = 1 + Math.sin(step * 2) * 0.045
      rig.body.scale.y = 0.68 * rig.look.scale * breathe
      rig.body.position.y = rig.bodyBaseY + Math.sin(step * 2 + 0.4) * 0.012

      // The shell leads the body by a fraction of a step, then settles back.
      rig.shell.position.x = rig.shellBaseX + Math.sin(step - 0.9) * 0.07 * rig.look.scale
      rig.shell.position.y = rig.shellBaseY + Math.sin(step * 2 + 0.7) * 0.022
      rig.shell.rotation.z = 0.12 + Math.sin(step * 0.5) * 0.04 * rig.look.wobble

      // Stalks: a slow wander, a forward lean, and a pull-in when worried.
      for (let i = 0; i < rig.stalks.length; i++) {
        const stalk = rig.stalks[i]
        const side = i === 0 ? -1 : 1
        stalk.rotation.z = -0.34 + gait.head * 0.8 + Math.sin(secs * 0.9 + rig.look.phase + i) * 0.09
        stalk.rotation.x =
          side * (0.26 + Math.sin(secs * 0.5 + i * 1.3 + rig.look.phase) * 0.1 * rig.look.wobble)
        stalk.scale.y = 1 - gait.retract * 0.62
      }

      rig.shadow.position.set(x, 0.012, rig.z + sway * 0.5)
      rig.trail.position.set(x / 2, 0.02, rig.z + sway * 0.5)
      rig.trail.scale.x = Math.max(0.001, x)

      rig.ring.visible = selected === run.snail.id
      rig.ring.position.set(x, 0.03, rig.z + sway * 0.5)
      rig.ring.scale.setScalar(rig.look.scale * 1.2)

      if (row?.rank === 1) {
        leaderId = run.snail.id
        leaderX = x
        leaderLane = rig.z
      }

      vector.set(x, 1.6 * rig.look.scale, rig.z + sway)
      vector.project(camera)
      if (vector.z < 1) {
        projected.push({
          id: run.snail.id,
          x: (vector.x * 0.5 + 0.5) * host.clientWidth,
          y: (-vector.y * 0.5 + 0.5) * host.clientHeight,
        })
      }
    }

    flag.visible = tick.phase === 'live' && leaderId !== ''
    flag.position.set(leaderX, 0, leaderLane)
    flag.rotation.z = Math.sin(secs * 1.3) * 0.04

    // Camera: the pack at every width, one runner when the trackside camera is
    // on. The leader stays in shot because the window is built around it.
    const width = host.clientWidth
    let wantCentre = 51
    let wantSpan = 112
    let wantElev = ELEV_BROADCAST

    if (view === 'trackside') {
      const rig = rigs.get(selected)
      wantCentre = rig ? rig.group.position.x : 50
      wantSpan = width < 720 ? 20 : 26
      wantElev = ELEV_TRACKSIDE
    } else {
      // Both widths follow the pack. A desk screen takes a wider window and is
      // centred on the middle of the pack, so the sand is even on both sides;
      // a phone keeps the leader near the right edge.
      const xs = options.heat.runs.map(
        (run) => (snap.byId.get(run.snail.id)?.progress ?? 0) * COURSE_CM,
      )
      const wide = width >= 720
      // A phone frame is limited by the depth of twelve lanes, not by its own
      // width, so the pack sat in a fifth of the stage at the gun. An eleven
      // centimetre floor at the start puts the pack in the middle third.
      const window = followWindow(xs, wide ? FOLLOW_MIN_SPAN : 11)
      const mid = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 50
      // A desk screen has the width to hold the pack; the old 1.8 multiplier
      // left two thirds of the wall empty at the start of a heat.
      wantSpan = wide ? Math.min(64, Math.max(22, window.span * 1.1)) : window.span
      const half = wantSpan / 2
      wantCentre = wide
        ? Math.max(half - 6, Math.min(100 - half + 6, mid))
        : window.center
    }

    // Ease rather than cut: a change of leader must not snap the camera.
    const ease = view === 'trackside' ? 0.16 : 0.09
    centre += (wantCentre - centre) * ease
    span += (wantSpan - span) * ease
    elev += (wantElev - elev) * ease

    const distance = fitDistance(camera, span, elev)
    camera.position.set(
      centre + (view === 'trackside' ? -distance * 0.12 : 0),
      1.4 + distance * Math.sin(elev),
      distance * Math.cos(elev),
    )
    // The look point sits a little above the ground, so the wall and its ruler
    // stay inside the frame at every width.
    camera.lookAt(centre, view === 'trackside' ? 1.8 : 1.35, 0)

    // Both bands are billboards: straight vertical stripes at every framing,
    // never diagonals.
    finish.quaternion.copy(camera.quaternion)
    startLine.quaternion.copy(camera.quaternion)

    renderer.render(scene, camera)
    if (!host.dataset.triangles) {
      host.dataset.triangles = String(renderer.info.render.triangles)
      host.dataset.draws = String(renderer.info.render.calls)
    }

    if (tick.phase === 'live' && !firstReported) {
      const winner = options.heat.runs.reduce((a, b) => (b.finishTime < a.finishTime ? b : a))
      if (snap.secs >= winner.finishTime && winner.finishTime <= RACE_MS / 1000) {
        firstReported = true
        options.onFirstFinish?.(winner.snail.id, winner.finishTime)
      }
    }

    if (!gateDone) {
      if (!gateStart) gateStart = now
      else frames++
      if (now - gateStart >= FPS_SAMPLE_MS) {
        gateDone = true
        host.dataset.fps = ((frames * 1000) / (now - gateStart)).toFixed(1)
        options.onFps?.(frames, now - gateStart)
      }
    }
  }

  const loop = () => {
    if (destroyed) return
    raf = requestAnimationFrame(loop)
    if (document.visibilityState === 'hidden') return
    draw(tickAt(Date.now()), performance.now())
  }

  // ---------- input ----------
  let downX = 0
  let downY = 0
  const onDown = (event: PointerEvent) => {
    downX = event.clientX
    downY = event.clientY
  }
  const onUp = (event: PointerEvent) => {
    // The tower has its own buttons; a tap there is not a tap on the wall.
    if ((event.target as HTMLElement | null)?.closest('.tower')) return
    const rect = host.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    if (Math.abs(event.clientX - downX) > 10 || Math.abs(event.clientY - downY) > 10) return
    const hit = pickTap(projected, x, y)
    if (hit) options.onBack(hit)
  }

  const onLost = (event: Event) => {
    event.preventDefault()
    options.onFatal?.()
  }

  host.addEventListener('pointerdown', onDown)
  host.addEventListener('pointerup', onUp)
  canvas.addEventListener('webglcontextlost', onLost)

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  loop()

  return {
    setCamera: (next) => {
      view = next
    },
    destroy: () => {
      destroyed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('webglcontextlost', onLost)
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined
        const list = Array.isArray(material) ? material : material ? [material] : []
        for (const item of list) {
          const map = (item as THREE.MeshStandardMaterial).map
          map?.dispose()
          item.dispose()
        }
      })
      wallTexture.dispose()
      finishTexture.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
