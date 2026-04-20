// Motor controller: drives joints toward keyframe targets using spring-damper physics.
// Spring-damper gives each joint momentum and natural deceleration — avoids snappy feel.

import { applyMotorTarget, getAllJoints } from './jointRegistry'
import type { JointName } from '@/lib/constants/jointLimits'
import { REST_POSE, JOINT_LIMITS, clampToLimits } from '@/lib/constants/jointLimits'

export interface Keyframe {
  time_ms: number
  joints: Partial<Record<JointName, number | [number, number, number]>>
}

export interface ActivePlan {
  id: string
  keyframes: Keyframe[]
  startTime: number
  completed: boolean
  onComplete?: () => void
}

let currentPlan: ActivePlan | null = null
// Holds joints from the last completed keyframe — arm stays in place after motion ends
let lastJoints: Partial<Record<JointName, number | [number, number, number]>> | null = null

export const liveJointSnapshot: Partial<Record<JointName, number | [number, number, number]>> = {}

// ─── Spring-damper state ──────────────────────────────────────────────────────
const _dof: Record<string, { cur: number; vel: number }> = {}

function ensureDof(key: string, init: number) {
  if (!_dof[key]) _dof[key] = { cur: init, vel: 0 }
}

function stepDof(key: string, target: number, k: number, d: number, dt: number): number {
  const s = _dof[key]
  const acc = (target - s.cur) * k - s.vel * d
  s.vel += acc * dt
  s.cur += s.vel * dt
  return s.cur
}

// [stiffness, damping] — slightly underdamped (ζ < 1) feels alive with natural overshoot
const SPRINGS: Partial<Record<string, [number, number]>> = {
  baseRotate:  [22, 7],
  shoulder:    [32, 9],
  elbow:       [38, 10],
  wrist:       [30, 8],
  leftFinger:  [55, 20],
  rightFinger: [55, 20],
}
const DEFAULT_SPRING: [number, number] = [30, 8]

function applySpring(name: JointName, target: number | [number, number, number], dt: number): number | [number, number, number] {
  const [k, d] = SPRINGS[name] ?? DEFAULT_SPRING

  if (typeof target === 'number') {
    ensureDof(name, target)
    return stepDof(name, target, k, d, dt)
  }

  const [tx, ty, tz] = target
  const kx = name + '.x', ky = name + '.y', kz = name + '.z'
  ensureDof(kx, tx); ensureDof(ky, ty); ensureDof(kz, tz)
  return [
    stepDof(kx, tx, k, d, dt),
    stepDof(ky, ty, k, d, dt),
    stepDof(kz, tz, k, d, dt),
  ]
}

// ─── Plan management ──────────────────────────────────────────────────────────
let prevNowMs = 0

export function startPlan(plan: Omit<ActivePlan, 'startTime' | 'completed'>) {
  currentPlan = { ...plan, startTime: performance.now(), completed: false }
}

export function clearPlan() { currentPlan = null; lastJoints = null }
export function getCurrentPlan(): ActivePlan | null { return currentPlan }

function lerp(a: number, b: number, t: number) { return a + (b - a) * t }

function lerpJoint(
  a: number | [number, number, number],
  b: number | [number, number, number],
  t: number
): number | [number, number, number] {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t)
  const av = a as [number, number, number]
  const bv = b as [number, number, number]
  return [lerp(av[0], bv[0], t), lerp(av[1], bv[1], t), lerp(av[2], bv[2], t)]
}

// ─── Main tick ────────────────────────────────────────────────────────────────
export function tickMotors(nowMs: number) {
  const dt = Math.min((nowMs - (prevNowMs || nowMs)) / 1000, 0.05)
  prevNowMs = nowMs

  let targetJoints: Partial<Record<JointName, number | [number, number, number]>>

  if (!currentPlan || currentPlan.completed) {
    // Hold last pose if we've ever run a plan; fall back to rest on first load
    targetJoints = lastJoints ?? { ...(REST_POSE as Partial<Record<JointName, number | [number, number, number]>>) }
  } else {
    const elapsed = nowMs - currentPlan.startTime
    const { keyframes } = currentPlan
    const nextIdx = keyframes.findIndex((k) => k.time_ms > elapsed)

    if (nextIdx === -1) {
      targetJoints = { ...keyframes[keyframes.length - 1].joints }
      lastJoints = targetJoints
      currentPlan.completed = true
      currentPlan.onComplete?.()
    } else if (nextIdx === 0) {
      targetJoints = { ...keyframes[0].joints }
    } else {
      const prev = keyframes[nextIdx - 1]
      const next = keyframes[nextIdx]
      const span = next.time_ms - prev.time_ms
      const t = span > 0 ? (elapsed - prev.time_ms) / span : 1

      targetJoints = { ...prev.joints }
      for (const [name, nextVal] of Object.entries(next.joints) as [JointName, number | [number, number, number]][]) {
        const prevVal = prev.joints[name]
        targetJoints[name] = prevVal !== undefined ? lerpJoint(prevVal, nextVal, t) : nextVal
      }
    }
  }

  // Apply spring-damper to joints in keyframe, clamping to joint limits every tick.
  // This prevents spring overshoot from exceeding the limits set in JOINT_LIMITS.
  for (const [name, target] of Object.entries(targetJoints) as [JointName, number | [number, number, number]][]) {
    let driven = applySpring(name, target, dt)
    driven = clampToLimits(name, driven)
    applyMotorTarget(name, driven)
    liveJointSnapshot[name] = driven
  }

  // Return unspecified joints smoothly to rest
  for (const [name] of getAllJoints()) {
    if (!(name in targetJoints)) {
      const rest = (REST_POSE as Record<string, number | [number, number, number]>)[name]
      if (rest === undefined) continue
      let driven = applySpring(name, rest, dt)
      driven = clampToLimits(name, driven)
      applyMotorTarget(name, driven)
      liveJointSnapshot[name] = driven
    }
  }
}

// Jog a single joint by delta radians — cancels any active plan and holds the new position.
// Automatically mirrors rightFinger when leftFinger is jogged.
export function jogJoint(name: JointName, delta: number) {
  if (currentPlan && !currentPlan.completed) currentPlan.completed = true

  const cur = (_dof[name]?.cur) ?? (REST_POSE[name] as number)
  const limits = JOINT_LIMITS[name]
  let next = (cur as number) + delta
  if (limits.type === 'revolute') next = Math.max(limits.min, Math.min(limits.max, next))

  if (!lastJoints) lastJoints = {}
  lastJoints[name] = next

  if (name === 'leftFinger') {
    const ml = JOINT_LIMITS['rightFinger']
    if (ml.type === 'revolute') {
      lastJoints['rightFinger'] = Math.max(ml.min, Math.min(ml.max, -next))
    }
  }
}

export function readLiveSnapshot(): typeof liveJointSnapshot {
  for (const name of getAllJoints().keys()) {
    if (liveJointSnapshot[name] === undefined) {
      liveJointSnapshot[name] = (REST_POSE as Record<string, number | [number, number, number]>)[name]
    }
  }
  return { ...liveJointSnapshot }
}
