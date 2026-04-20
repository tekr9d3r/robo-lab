'use client'
import { useRobotStore } from '@/store/robotStore'
import { JOINT_LIMITS, type JointName } from '@/lib/constants/jointLimits'

function formatAngle(val: number | [number, number, number] | undefined): string {
  if (val === undefined) return '—'
  if (typeof val === 'number') {
    return `${(val * 180 / Math.PI).toFixed(1)}°`
  }
  const [x, y, z] = val
  return `[${(x * 180 / Math.PI).toFixed(0)}° ${(y * 180 / Math.PI).toFixed(0)}° ${(z * 180 / Math.PI).toFixed(0)}°]`
}

function getBarWidth(val: number | [number, number, number] | undefined, name: JointName): number {
  if (val === undefined) return 0
  const limits = JOINT_LIMITS[name]
  if (limits.type === 'revolute') {
    const range = limits.max - limits.min
    if (range === 0) return 0
    return Math.round(((val as number) - limits.min) / range * 100)
  }
  // Gimbal: show magnitude relative to max reach
  const [x, y, z] = val as [number, number, number]
  const mag = Math.sqrt(x * x + y * y + z * z)
  return Math.min(100, Math.round(mag * 35))
}

const JOINT_ORDER: JointName[] = [
  'baseRotate',
  'shoulder',
  'elbow',
  'wrist',
  'leftFinger',
  'rightFinger',
]

const JOINT_LABELS: Record<JointName, string> = {
  baseRotate:  'Axis 1 — Base (yaw)',
  shoulder:    'Axis 2 — Shoulder (pitch)',
  elbow:       'Axis 3 — Elbow (pitch)',
  wrist:       'Axis 4 — Wrist (pitch)',
  leftFinger:  'L Finger (jaw)',
  rightFinger: 'R Finger (jaw)',
}

export function JointReadouts() {
  const readouts = useRobotStore((s) => s.jointReadouts)

  return (
    <div className="flex flex-col gap-1">
      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-1">
        Joint Telemetry
      </div>
      {JOINT_ORDER.map((name) => {
        const val = readouts[name]
        const bar = getBarWidth(val, name)
        const limits = JOINT_LIMITS[name]
        const dof = limits.type === 'gimbal' ? '3-DOF' : '1-DOF'
        return (
          <div key={name} className="flex items-center gap-2">
            <div className="w-28 text-[10px] text-zinc-400 font-mono truncate">
              {JOINT_LABELS[name]}
            </div>
            <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-100"
                style={{ width: `${bar}%` }}
              />
            </div>
            <div className="w-24 text-[10px] text-zinc-300 font-mono text-right">
              {formatAngle(val)}
            </div>
            <div className="w-10 text-[9px] text-zinc-600 font-mono">
              {dof}
            </div>
          </div>
        )
      })}
    </div>
  )
}
