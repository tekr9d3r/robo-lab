import type { Keyframe } from '@/lib/physics/motorController'

export interface MovementMemory {
  id: string
  command: string
  commandNormalized: string[]   // lowercased tokens for Jaccard search
  keyframes: Keyframe[]
  totalDuration: number         // ms
  successRating: number         // 0–1, from thumbs up/down
  educationalNote: string
  executionCount: number
  timestamp: number
}
