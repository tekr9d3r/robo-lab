'use client'
import { startPlan } from '@/lib/physics/motorController'
import { encodeRobotState } from '@/lib/physics/stateEncoder'
import { findRelevantMemories } from '@/lib/memory/similaritySearch'
import { useRobotStore } from '@/store/robotStore'
import { useMemoryStore } from '@/store/memoryStore'
import { v4 as uuidv4 } from 'uuid'
import type { Keyframe } from '@/lib/physics/motorController'

export interface BrainResponse {
  movement_plan: string
  keyframes: Keyframe[]
  educational_note: string
  success_criteria: string
  total_duration: number
}

export async function submitGoal(goal: string): Promise<BrainResponse> {
  const setBrainStatus = useRobotStore.getState().setBrainStatus
  const setActivePlan  = useRobotStore.getState().setActivePlan
  const addHistory     = useRobotStore.getState().addHistoryEntry
  const setNote        = useRobotStore.getState().setEducationalNote
  const completePlan   = useRobotStore.getState().completePlan

  const memories = useMemoryStore.getState().memories ?? []
  const relevant = findRelevantMemories(goal, memories)
  const robotState = encodeRobotState()

  const id = uuidv4()

  setBrainStatus('thinking')
  addHistory({
    id,
    command: goal,
    interpretation: '…',
    timestamp: Date.now(),
    status: 'executing',
  })

  let result: BrainResponse

  try {
    const res = await fetch('/api/brain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goal,
        robotState,
        memories: relevant.map((m) => ({
          command: m.command,
          keyframes: m.keyframes,
          educationalNote: m.educationalNote,
          successRating: m.successRating,
        })),
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }))
      throw new Error(err.error ?? 'Brain request failed')
    }

    result = await res.json()
  } catch (err) {
    setBrainStatus('error', err instanceof Error ? err.message : 'Unknown error')
    throw err
  }

  // Set plan in UI store for timeline display
  setBrainStatus('executing')
  setNote(result.educational_note)
  setActivePlan({
    id,
    command: goal,
    interpretation: result.movement_plan,
    keyframes: result.keyframes,
    totalDuration: result.total_duration,
    startTime: performance.now(),
  })

  // Start motor execution
  startPlan({
    id,
    keyframes: result.keyframes,
    onComplete: () => completePlan(id),
  })

  return result
}
