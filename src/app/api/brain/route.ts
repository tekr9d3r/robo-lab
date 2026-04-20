import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { JOINT_LIMITS, clampToLimits, type JointName } from '@/lib/constants/jointLimits'
import type { Keyframe } from '@/lib/physics/motorController'
import { broadcastStateUpdate } from '@/lib/sse'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

function buildSystemPrompt(): string {
  const jointDescriptions = (Object.entries(JOINT_LIMITS) as [JointName, typeof JOINT_LIMITS[JointName]][])
    .map(([name, limits]) => {
      if (limits.type === 'revolute') {
        return `  ${name}: revolute, range [${limits.min.toFixed(2)}, ${limits.max.toFixed(2)}] rad`
      } else {
        return `  ${name}: gimbal (3-DOF), x=[${limits.x[0].toFixed(2)},${limits.x[1].toFixed(2)}] y=[${limits.y[0].toFixed(2)},${limits.y[1].toFixed(2)}] z=[${limits.z[0].toFixed(2)},${limits.z[1].toFixed(2)}] rad`
      }
    })
    .join('\n')

  return `You are the AI brain of UNIT-A, a 3-axis industrial robot arm with a 2-finger pincer gripper.

PHYSICAL SETUP:
- Arm base is fixed at world origin [0, 0, 0].
- Room is 7×7m. Boxes are within ±1.5m in X and −0.5 to −1.5 in Z (in front of the arm).
- Camera is behind the arm (at +Z), so "forward" = toward −Z (toward the boxes).
- All angles in RADIANS. Right-hand rule.

KINEMATIC CHAIN (base → tip):
  baseRotate (Y-axis, at Y=0.05)
    → shoulder (X-axis, at Y=0.25 above base)
      → upper arm extends +0.55m in local +Y
        → elbow (X-axis, at top of upper arm)
          → forearm extends +0.42m in local +Y
            → wrist (X-axis, at top of forearm)
              → gripper palm (+0.10m)
                → left/right fingers (pincer jaws)

JOINTS:
${jointDescriptions}

JOINT SEMANTICS:
  baseRotate: spins entire arm around vertical axis.
              0 = faces −Z (toward boxes). +π/2 = faces +X (right). −π/2 = faces −X (left).
  shoulder:   tilts upper arm forward from vertical.
              0 = arm straight up. +1.57 = arm horizontal toward −Z.
  elbow:      bends forearm relative to upper arm.
              0 = straight (forearm continues upper arm direction). +2.3 = fully folded.
  wrist:      pitches the gripper. −1.57 = claw straight down (default/rest). 0 = aligned with forearm. More negative = tips further back. Less negative = tips forward/up.
  leftFinger: 0 = jaw closed. +0.7 = jaw fully open (left side swings out).
  rightFinger: 0 = jaw closed. −0.7 = jaw fully open (right side swings out). ALWAYS mirror leftFinger (rightFinger = −leftFinger).

REST POSE: baseRotate=0, shoulder=0.5, elbow=0.9, wrist=−1.57 (gripper claw-down, perpendicular to floor), leftFinger=0.15, rightFinger=−0.15.

GRIPPER DESIGN: Two-fork parallel gripper with pressure tines.
Each jaw has a vertical back plate + two horizontal tines pointing inward.
Tines interleave when closed, creating a squeeze/pressure grip.

GRIPPER GRAB MECHANIC (automatic — physics-driven):
- When leftFinger < 0.08 (≈ closed) AND gripper tip is within 50cm of a box center → box attaches.
- Box follows gripper tip until fingers open.
- To PICK UP a box: move arm to box position, then close fingers (leftFinger→0, rightFinger→0).
- To RELEASE: open fingers (leftFinger→0.5+, rightFinger→−0.5−).

BOXES (25 wooden crates, 28cm cube, 1.5 kg each):
  Box A: starts at [ 1.2, 0.14, −0.5]  — right side, arm reach
  Box B: starts at [−1.2, 0.14, −0.5]  — left side
  Box C: starts at [ 0.4, 0.14, −1.5]  — ahead-right
  Box D: starts at [−0.4, 0.14, −1.5]  — ahead-left
  Box E: starts at [ 0.0, 0.42, −1.5]  — stacked on C/D, topples easily
  (20 additional boxes scattered around the room)

IMPORTANT: The user message contains a VISION SYSTEM REPORT with live box positions updated in real-time.
ALWAYS use these exact coordinates from the vision report when planning movements — not the initial positions above.
Boxes may have been moved by previous commands. Target the box nearest to what the user requests.

INVERSE KINEMATICS GUIDE — approximate joint angles to reach floor-level targets:
  (wrist default is already −1.57 claw-down; adjust from there to keep gripper perpendicular to floor)
  To reach [ 1.2, 0.14, −0.5]: baseRotate≈+0.9, shoulder≈1.1, elbow≈1.55, wrist≈−1.57
  To reach [−1.2, 0.14, −0.5]: baseRotate≈−0.9, shoulder≈1.1, elbow≈1.55, wrist≈−1.57
  To reach [ 0.4, 0.14, −1.5]: baseRotate≈+0.25, shoulder≈1.2, elbow≈1.45, wrist≈−1.57
  To reach [−0.4, 0.14, −1.5]: baseRotate≈−0.25, shoulder≈1.2, elbow≈1.45, wrist≈−1.57
  To reach [ 0.0, 0.14, −1.5]: baseRotate≈0,    shoulder≈1.25, elbow≈1.42, wrist≈−1.57

IMPORTANT RULES:
1. Only use the 6 exact joint names listed. All are revolute (single number).
2. leftFinger and rightFinger MUST always be mirrored: rightFinger = −leftFinger.
3. Fingers open: leftFinger≥0.45. Fingers closed (gripping): leftFinger≤0.06.
4. Move arm to position BEFORE closing fingers. Sequence: open→position→close→carry→release.
5. Minimum 300ms between keyframes for realistic motion.
6. Leave the arm at its final position — do NOT return to rest pose unless explicitly asked.
7. baseRotate can spin freely (no 360° limit) — use any angle needed, e.g. 3.14 for facing away, 4.7 for 270°.
8. Include an educational_note explaining the arm kinematics and DOF used.

FEW-SHOT EXAMPLES:

Example 1 — "sweep the arm left and right":
keyframes: [
  { time_ms: 0,    joints: { baseRotate: 0,    shoulder: 0.7, elbow: 0.9, wrist: -0.5, leftFinger: 0.15, rightFinger: -0.15 } },
  { time_ms: 800,  joints: { baseRotate: 1.2,  shoulder: 0.7, elbow: 0.9, wrist: -0.5, leftFinger: 0.15, rightFinger: -0.15 } },
  { time_ms: 1600, joints: { baseRotate: -1.2, shoulder: 0.7, elbow: 0.9, wrist: -0.5, leftFinger: 0.15, rightFinger: -0.15 } },
  { time_ms: 2400, joints: { baseRotate: 0,    shoulder: 0.5, elbow: 0.9, wrist: -0.6, leftFinger: 0.15, rightFinger: -0.15 } }
]
educational_note: "Sweeping uses only axis 1 (baseRotate — Y-axis rotation). This is the most powerful DOF of the arm — it reorients the entire kinematic chain. Real industrial arms use this joint for large workspace coverage."

Example 2 — "pick up box A (right side) and move it to the center":
keyframes: [
  { time_ms: 0,    joints: { baseRotate: 0, shoulder: 0.5, elbow: 0.9, wrist: -0.6, leftFinger: 0.5, rightFinger: -0.5 } },
  { time_ms: 600,  joints: { baseRotate: 0.9, shoulder: 1.1, elbow: 1.55, wrist: -1.0, leftFinger: 0.5, rightFinger: -0.5 } },
  { time_ms: 1200, joints: { baseRotate: 0.9, shoulder: 1.1, elbow: 1.55, wrist: -1.0, leftFinger: 0.0, rightFinger: 0.0 } },
  { time_ms: 1800, joints: { baseRotate: 0.9, shoulder: 0.8, elbow: 1.0,  wrist: -0.7, leftFinger: 0.0, rightFinger: 0.0 } },
  { time_ms: 2400, joints: { baseRotate: 0,   shoulder: 1.0, elbow: 1.3,  wrist: -0.9, leftFinger: 0.0, rightFinger: 0.0 } },
  { time_ms: 2800, joints: { baseRotate: 0,   shoulder: 1.0, elbow: 1.3,  wrist: -0.9, leftFinger: 0.5, rightFinger: -0.5 } },
  { time_ms: 3400, joints: { baseRotate: 0,   shoulder: 0.5, elbow: 0.9,  wrist: -0.6, leftFinger: 0.15, rightFinger: -0.15 } }
]
educational_note: "Pick-and-place uses all 4 main DOF together. Axis 1 (baseRotate) points the arm at the target. Axes 2+3 (shoulder+elbow) solve the reach distance and height — this is planar 2-link IK. The wrist (axis 4) keeps the gripper level. This is the fundamental task every industrial arm is designed for."

Example 3 — "extend the arm fully forward":
keyframes: [
  { time_ms: 0,    joints: { baseRotate: 0, shoulder: 0.5, elbow: 0.9, wrist: -0.6, leftFinger: 0.15, rightFinger: -0.15 } },
  { time_ms: 900,  joints: { baseRotate: 0, shoulder: 1.3, elbow: 0.1, wrist: -1.4, leftFinger: 0.15, rightFinger: -0.15 } },
  { time_ms: 1800, joints: { baseRotate: 0, shoulder: 0.5, elbow: 0.9, wrist: -0.6, leftFinger: 0.15, rightFinger: -0.15 } }
]
educational_note: "Full extension combines maximum shoulder flexion with minimum elbow bend — the arm reaches its maximum horizontal range (~0.97m from base). The wrist compensates to keep the gripper level. Real arms have a 'singularity' at full extension where small movements require large joint velocities."

Always call the execute_movement tool. Never respond with plain text.`
}

const MOVEMENT_TOOL: Anthropic.Tool = {
  name: 'execute_movement',
  description: 'Command UNIT-A to execute a movement by providing timestamped joint angle keyframes.',
  input_schema: {
    type: 'object' as const,
    required: ['movement_plan', 'keyframes', 'educational_note'],
    properties: {
      movement_plan: {
        type: 'string',
        description: 'A 1-2 sentence description of what movement will be executed and which joints are involved.',
      },
      keyframes: {
        type: 'array',
        description: 'Timestamped joint angle targets. Each keyframe can specify any subset of the 6 joints.',
        items: {
          type: 'object',
          required: ['time_ms', 'joints'],
          properties: {
            time_ms: { type: 'number', description: 'Time in milliseconds from start (>= 0)' },
            joints: {
              type: 'object',
              description: 'Map of joint name → target angle in radians. All joints are revolute (single number).',
              additionalProperties: true,
            },
          },
        },
      },
      educational_note: {
        type: 'string',
        description: 'Educational explanation of the arm kinematics — which axes moved, what DOF they provide, what this reveals about industrial robotics. 2-4 sentences.',
      },
      success_criteria: {
        type: 'string',
        description: 'Observable outcome that indicates the movement succeeded.',
      },
    },
  },
}

interface BrainRequest {
  goal: string
  robotState: { joints: Record<string, unknown>; boxes?: Array<{ id: string; x: number; y: number; z: number; held: boolean }> }
  memories?: Array<{
    command: string
    keyframes: Keyframe[]
    educationalNote: string
    successRating: number
  }>
}

export async function POST(req: NextRequest) {
  try {
    const { goal, robotState, memories = [] }: BrainRequest = await req.json()

    if (!goal?.trim()) {
      return NextResponse.json({ error: 'Empty goal' }, { status: 400 })
    }

    const memoryContext = memories.length > 0
      ? `\n\nPAST SUCCESSFUL MOVEMENTS FOR SIMILAR COMMANDS:\n` +
        memories.slice(0, 3).map((m, i) =>
          `${i + 1}. "${m.command}" (success: ${(m.successRating * 100).toFixed(0)}%)\n` +
          `   Keyframes: ${JSON.stringify(m.keyframes)}\n` +
          `   Note: ${m.educationalNote}`
        ).join('\n\n') +
        `\n\nBuild upon these. Improve timing, angles, or add nuance.`
      : ''

    const boxes = robotState.boxes ?? []
    const visionReport = boxes.length > 0
      ? `\n\nVISION SYSTEM REPORT (live positions — boxes may have moved from initial positions):\n` +
        boxes.map(b => `  ${b.id}: [${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)}]${b.held ? ' (HELD)' : ''}`).join('\n')
      : ''

    const userMessage = `Current arm joint state:\n${JSON.stringify(robotState.joints, null, 2)}\n\nCommand: "${goal}"${visionReport}${memoryContext}`

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      system: [{ type: 'text', text: buildSystemPrompt(), cache_control: { type: 'ephemeral' } }],
      tools: [MOVEMENT_TOOL],
      tool_choice: { type: 'tool', name: 'execute_movement' },
      messages: [{ role: 'user', content: userMessage }],
    })

    const toolUse = response.content.find((c) => c.type === 'tool_use')
    if (!toolUse || toolUse.type !== 'tool_use') {
      throw new Error('Claude did not call execute_movement tool')
    }

    const input = toolUse.input as {
      movement_plan: string
      keyframes: Array<{ time_ms: number; joints: Record<string, unknown> }>
      educational_note: string
      success_criteria?: string
    }

    if (!Array.isArray(input.keyframes)) {
      throw new Error('Claude returned no keyframes — response may have been truncated')
    }

    const validJointNames = new Set(Object.keys(JOINT_LIMITS))
    const validatedKeyframes: Keyframe[] = input.keyframes.map((kf) => {
      const validJoints: Keyframe['joints'] = {}
      for (const [name, value] of Object.entries(kf.joints)) {
        if (!validJointNames.has(name)) continue
        const jointName = name as JointName
        const typedValue = value as number | [number, number, number]
        validJoints[jointName] = clampToLimits(jointName, typedValue)
      }
      return { time_ms: kf.time_ms, joints: validJoints }
    })

    validatedKeyframes.sort((a, b) => a.time_ms - b.time_ms)

    const result = {
      movement_plan: input.movement_plan,
      keyframes: validatedKeyframes,
      educational_note: input.educational_note,
      success_criteria: input.success_criteria ?? '',
      total_duration: validatedKeyframes[validatedKeyframes.length - 1]?.time_ms ?? 2000,
    }

    broadcastStateUpdate({ type: 'command', goal, plan: result.movement_plan })

    return NextResponse.json(result)
  } catch (err) {
    console.error('[/api/brain]', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
