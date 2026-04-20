// 3-axis industrial robot arm — all angles in radians.

export type JointName =
  | 'baseRotate'   // Y-axis: spins the whole arm (−π … +π)
  | 'shoulder'     // X-axis: tilts upper arm forward/back (0=up, +1.5=horizontal fwd)
  | 'elbow'        // X-axis: bends forearm (0=straight, +2.3=fully folded)
  | 'wrist'        // X-axis: pitches gripper (0=aligned with forearm)
  | 'leftFinger'   // Z-axis: left jaw opens outward (0=closed, +0.7=open)
  | 'rightFinger'  // Z-axis: right jaw opens outward (0=closed, −0.7=open)

export type RevoluteLimits = { type: 'revolute'; axis: [number, number, number]; min: number; max: number }
export type GimbalLimits   = { type: 'gimbal'; x: [number, number]; y: [number, number]; z: [number, number] }
export type JointLimits    = RevoluteLimits | GimbalLimits

export const JOINT_LIMITS: Record<JointName, JointLimits> = {
  baseRotate:  { type: 'revolute', axis: [0, 1, 0], min: -Math.PI * 4, max: Math.PI * 4 },
  shoulder:    { type: 'revolute', axis: [1, 0, 0], min: -0.1,     max: 1.40    },
  elbow:       { type: 'revolute', axis: [1, 0, 0], min: -0.2,     max: 1.80    },
  wrist:       { type: 'revolute', axis: [1, 0, 0], min: -2.2,     max: 1.6     },
  leftFinger:  { type: 'revolute', axis: [0, 0, 1], min:  0,       max: 0.7     },
  rightFinger: { type: 'revolute', axis: [0, 0, 1], min: -0.7,     max: 0       },
}

export const MOTOR_PARAMS: Record<JointName, { stiffness: number; damping: number }> = {
  baseRotate:  { stiffness: 20, damping: 7  },
  shoulder:    { stiffness: 30, damping: 9  },
  elbow:       { stiffness: 35, damping: 10 },
  wrist:       { stiffness: 28, damping: 8  },
  leftFinger:  { stiffness: 50, damping: 12 },
  rightFinger: { stiffness: 50, damping: 12 },
}

export const REST_POSE: Record<JointName, number | [number, number, number]> = {
  baseRotate:  0,
  shoulder:    0.5,
  elbow:       0.9,
  wrist:      -1.57,
  leftFinger:  0.15,
  rightFinger:-0.15,
}

export function clampToLimits(
  jointName: JointName,
  value: number | [number, number, number]
): number | [number, number, number] {
  const limits = JOINT_LIMITS[jointName]
  if (limits.type === 'revolute') {
    return Math.max(limits.min, Math.min(limits.max, value as number))
  }
  const [x, y, z] = value as [number, number, number]
  return [
    Math.max(limits.x[0], Math.min(limits.x[1], x)),
    Math.max(limits.y[0], Math.min(limits.y[1], y)),
    Math.max(limits.z[0], Math.min(limits.z[1], z)),
  ]
}
