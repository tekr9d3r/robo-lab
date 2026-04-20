'use client'
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, CuboidCollider, useBeforePhysicsStep } from '@react-three/rapier'
import type { RapierRigidBody } from '@react-three/rapier'
import { liveGripperState } from '@/lib/physics/liveGripperState'
import { liveBoxPositions } from '@/lib/physics/liveBoxPositions'

const BOX_SIZE = 0.28
const GRAB_RADIUS = 0.5
const HALF = BOX_SIZE / 2
const S = BOX_SIZE

// Boxes spread all around the room (7×7m, arm at origin)
const INITIAL_POSITIONS: [number, number, number][] = [
  // Front (+Z, between arm and camera)
  [ 0.8,  HALF,  0.8],
  [-0.8,  HALF,  0.8],
  [ 1.6,  HALF,  1.2],
  [-1.6,  HALF,  1.2],
  [ 0.0,  HALF,  2.0],

  // Back (-Z, away from camera)
  [ 0.8,  HALF, -0.8],
  [-0.8,  HALF, -0.8],
  [ 0.0,  HALF, -2.0],
  [ 1.4,  HALF, -2.2],
  [-1.4,  HALF, -2.2],

  // Right side (+X)
  [ 2.0,  HALF,  0.0],
  [ 2.4,  HALF, -1.0],
  [ 2.4,  HALF,  1.0],
  [ 1.8,  HALF, -2.5],
  [ 2.8,  HALF,  0.5],

  // Left side (-X)
  [-2.0,  HALF,  0.0],
  [-2.4,  HALF, -1.0],
  [-2.4,  HALF,  1.0],
  [-1.8,  HALF, -2.5],
  [-2.8,  HALF,  0.5],

  // Corners
  [ 2.8,  HALF, -2.8],
  [-2.8,  HALF, -2.8],
  [ 2.8,  HALF,  2.8],
  [-2.8,  HALF,  2.8],
  // Center stack
  [ 0.0,  HALF + S, -1.2],
]

const DYNAMIC   = 0
const KINEMATIC = 2

// Module-level reset flag — set by requestBoxReset(), consumed in useBeforePhysicsStep
let _resetRequested = false
export function requestBoxReset() { _resetRequested = true }

export function BoxArena() {
  const bodyRefs      = useRef<(RapierRigidBody | null)[]>(Array(25).fill(null))
  const heldIdx       = useRef<number>(-1)
  const wasGripping   = useRef(false)
  // Release debounce — require 12 consecutive non-gripping frames before dropping.
  // Prevents underdamped finger spring oscillation from accidentally releasing the box.
  const releaseFrames = useRef(0)

  // Write live positions for Claude vision each frame
  useFrame(() => {
    const held = heldIdx.current
    for (let i = 0; i < bodyRefs.current.length; i++) {
      const rb = bodyRefs.current[i]
      if (!rb) continue
      const t = rb.translation()
      liveBoxPositions[i].x = t.x
      liveBoxPositions[i].y = t.y
      liveBoxPositions[i].z = t.z
      liveBoxPositions[i].held = i === held
    }
  })

  useBeforePhysicsStep(() => {
    // ── Reset ───────────────────────────────────────────────────────────────
    if (_resetRequested) {
      _resetRequested = false
      for (let i = 0; i < bodyRefs.current.length; i++) {
        const rb = bodyRefs.current[i]
        if (!rb) continue
        const [x, y, z] = INITIAL_POSITIONS[i]
        rb.setBodyType(DYNAMIC, true)
        rb.setTranslation({ x, y, z }, true)
        rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true)
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true)
      }
      heldIdx.current = -1
      wasGripping.current = false
      releaseFrames.current = 0
      return
    }

    const { px, py, pz, isGripping } = liveGripperState
    const held = heldIdx.current

    // Guard against NaN gripper position (can happen mid-animation)
    if (!isFinite(px) || !isFinite(py) || !isFinite(pz)) return

    // ── Grab ─────────────────────────────────────────────────────────────────
    if (isGripping && !wasGripping.current && held === -1) {
      let nearest = -1, nearestDist = GRAB_RADIUS
      for (let i = 0; i < bodyRefs.current.length; i++) {
        const rb = bodyRefs.current[i]
        if (!rb) continue
        const t = rb.translation()
        const dist = Math.sqrt((t.x - px) ** 2 + (t.y - py) ** 2 + (t.z - pz) ** 2)
        if (dist < nearestDist) { nearest = i; nearestDist = dist }
      }
      if (nearest >= 0) {
        bodyRefs.current[nearest]?.setBodyType(KINEMATIC, true)
        heldIdx.current = nearest
        releaseFrames.current = 0
      }
    }

    // ── Carry ─────────────────────────────────────────────────────────────────
    // Place box center at gripper tip (arm IK aims tip at box center, so no offset needed).
    // Clamp to at least HALF above floor so the box never teleports underground.
    if (held >= 0) {
      const ty = Math.max(HALF, py)
      bodyRefs.current[held]?.setNextKinematicTranslation({ x: px, y: ty, z: pz })
    }

    // ── Release — debounced ────────────────────────────────────────────────────
    // Only release after 12 consecutive non-gripping frames (~200ms).
    // This absorbs the underdamped finger spring briefly crossing the threshold.
    if (!isGripping && held >= 0) {
      releaseFrames.current += 1
      if (releaseFrames.current >= 12) {
        const rb = bodyRefs.current[held]
        if (rb) {
          rb.setBodyType(DYNAMIC, true)
          rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
        }
        heldIdx.current = -1
        releaseFrames.current = 0
      }
    } else {
      releaseFrames.current = 0
    }

    wasGripping.current = isGripping
  })

  return (
    <>
      {INITIAL_POSITIONS.map((pos, i) => (
        <RigidBody
          key={i}
          ref={(el) => { bodyRefs.current[i] = el }}
          type="dynamic"
          position={pos}
          colliders={false}
          friction={0.8}
          restitution={0.12}
          linearDamping={0.4}
          angularDamping={0.5}
        >
          <CuboidCollider args={[HALF, HALF, HALF]} mass={1.5} />
          <mesh castShadow receiveShadow>
            <boxGeometry args={[BOX_SIZE, BOX_SIZE, BOX_SIZE]} />
            <meshStandardMaterial color="#c4a265" metalness={0.05} roughness={0.85} />
          </mesh>
        </RigidBody>
      ))}
    </>
  )
}
