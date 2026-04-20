// Encodes current robot state into a JSON payload for Claude.
// Called once per user command (not every frame).

import { readLiveSnapshot } from './motorController'
import { JOINT_LIMITS, type JointName } from '@/lib/constants/jointLimits'
import { liveBoxPositions } from './liveBoxPositions'

export interface EncodedRobotState {
  joints: Record<string, {
    currentAngle: number | [number, number, number]
    limits: { min?: number; max?: number; x?: number[]; y?: number[]; z?: number[] }
    type: 'revolute' | 'gimbal'
  }>
  boxes: Array<{ id: string; x: number; y: number; z: number; held: boolean }>
}

export function encodeRobotState(): EncodedRobotState {
  const snapshot = readLiveSnapshot()
  const joints: EncodedRobotState['joints'] = {}

  for (const [name, limits] of Object.entries(JOINT_LIMITS) as [JointName, typeof JOINT_LIMITS[JointName]][]) {
    const current = snapshot[name]
    if (limits.type === 'revolute') {
      joints[name] = {
        currentAngle: current ?? 0,
        limits: { min: limits.min, max: limits.max },
        type: 'revolute',
      }
    } else {
      joints[name] = {
        currentAngle: (current as [number, number, number]) ?? [0, 0, 0],
        limits: { x: limits.x, y: limits.y, z: limits.z },
        type: 'gimbal',
      }
    }
  }

  const boxes = liveBoxPositions.map((b, i) => ({
    id: `Box-${String(i).padStart(2, '0')}`,
    x: parseFloat(b.x.toFixed(2)),
    y: parseFloat(b.y.toFixed(2)),
    z: parseFloat(b.z.toFixed(2)),
    held: b.held,
  }))

  return { joints, boxes }
}
