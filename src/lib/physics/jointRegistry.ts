// Runtime map of joint name → Three.js Object3D + rotation mode.
// Revolute joints: single axis, target is a number.
// Gimbal joints: all 3 axes on one group, target is [x, y, z].
// No Rapier — pure forward kinematics.

import type { Object3D } from 'three'
import type { JointName } from '@/lib/constants/jointLimits'

type RotationAxis = 'x' | 'y' | 'z' | 'gimbal'

interface JointEntry {
  object: Object3D
  axis: RotationAxis
}

const registry = new Map<JointName, JointEntry>()

export function registerJoint(name: JointName, object: Object3D, axis: RotationAxis) {
  registry.set(name, { object, axis })
}

export function unregisterJoint(name: JointName) {
  registry.delete(name)
}

export function getAllJoints(): Map<JointName, JointEntry> {
  return registry
}

export function applyMotorTarget(name: JointName, target: number | [number, number, number]) {
  const entry = registry.get(name)
  if (!entry) return

  if (entry.axis === 'gimbal') {
    const [x, y, z] = target as [number, number, number]
    entry.object.rotation.x = x
    entry.object.rotation.y = y
    entry.object.rotation.z = z
  } else {
    entry.object.rotation[entry.axis] = target as number
  }
}
