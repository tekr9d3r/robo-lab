'use client'
import { create } from 'zustand'
import type { Keyframe } from '@/lib/physics/motorController'
import type { JointName } from '@/lib/constants/jointLimits'

export type BrainStatus = 'idle' | 'thinking' | 'executing' | 'error'

export interface ActivePlanInfo {
  id: string
  command: string
  interpretation: string
  keyframes: Keyframe[]
  totalDuration: number
  startTime: number
}

export interface CommandHistoryEntry {
  id: string
  command: string
  interpretation: string
  timestamp: number
  status: 'executing' | 'complete' | 'failed'
}

interface RobotStore {
  // Brain status
  brainStatus: BrainStatus
  brainError: string | undefined

  // Active plan info (for UI display only — actual execution is in motorController)
  activePlan: ActivePlanInfo | null

  // Command history
  commandHistory: CommandHistoryEntry[]

  // Joint readouts (updated at 10Hz from liveJointSnapshot)
  jointReadouts: Partial<Record<JointName, number | [number, number, number]>>

  // Educational note from last Claude response
  lastEducationalNote: string | null

  // UI toggles
  showJointLabels: boolean
  showDebugWireframe: boolean
  showForceVectors: boolean
  showCoM: boolean

  // Viewer count (from SSE)
  viewerCount: number

  // Actions
  setBrainStatus: (status: BrainStatus, error?: string | undefined) => void
  setActivePlan: (plan: ActivePlanInfo | null) => void
  completePlan: (id: string) => void
  addHistoryEntry: (entry: CommandHistoryEntry) => void
  setJointReadouts: (readouts: Partial<Record<JointName, number | [number, number, number]>>) => void
  setEducationalNote: (note: string) => void
  toggle: (key: 'showJointLabels' | 'showDebugWireframe' | 'showForceVectors' | 'showCoM') => void
  setViewerCount: (n: number) => void
}

export const useRobotStore = create<RobotStore>((set) => ({
  brainStatus: 'idle',
  brainError: undefined,
  activePlan: null,
  commandHistory: [],
  jointReadouts: {},
  lastEducationalNote: null,
  showJointLabels: false,
  showDebugWireframe: false,
  showForceVectors: false,
  showCoM: true,
  viewerCount: 1,

  setBrainStatus: (status, error = undefined) =>
    set({ brainStatus: status, brainError: error }),

  setActivePlan: (plan) => set({ activePlan: plan }),

  completePlan: (id) =>
    set((state) => ({
      activePlan: state.activePlan?.id === id ? null : state.activePlan,
      brainStatus: 'idle',
      commandHistory: state.commandHistory.map((e) =>
        e.id === id ? { ...e, status: 'complete' } : e
      ),
    })),

  addHistoryEntry: (entry) =>
    set((state) => ({
      commandHistory: [entry, ...state.commandHistory].slice(0, 30),
    })),

  setJointReadouts: (readouts) => set({ jointReadouts: readouts }),

  setEducationalNote: (note) => set({ lastEducationalNote: note }),

  toggle: (key) => set((state) => ({ [key]: !state[key] })),

  setViewerCount: (n) => set({ viewerCount: n }),
}))
