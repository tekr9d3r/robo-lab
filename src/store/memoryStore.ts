'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import type { MovementMemory } from '@/lib/memory/memoryTypes'
import type { Keyframe } from '@/lib/physics/motorController'
import { tokenize } from '@/lib/memory/similaritySearch'

const MAX_MEMORIES = 50

interface MemoryStore {
  memories: MovementMemory[]
  saveMemory: (params: {
    command: string
    keyframes: Keyframe[]
    totalDuration: number
    educationalNote: string
    successRating?: number
  }) => string
  rateMemory: (id: string, rating: number) => void
  deleteMemory: (id: string) => void
  incrementExecution: (id: string) => void
  getAll: () => MovementMemory[]
}

export const useMemoryStore = create<MemoryStore>()(
  persist(
    (set, get) => ({
      memories: [],

      saveMemory: ({ command, keyframes, totalDuration, educationalNote, successRating = 0.5 }) => {
        const id = uuidv4()
        const commandNormalized = tokenize(command)
        const newMemory: MovementMemory = {
          id,
          command,
          commandNormalized,
          keyframes,
          totalDuration,
          successRating,
          educationalNote,
          executionCount: 1,
          timestamp: Date.now(),
        }

        set((state) => {
          // Replace existing memory with same normalized command if lower rating
          const filtered = state.memories.filter(
            (m) =>
              m.commandNormalized.join(' ') !== commandNormalized.join(' ') ||
              m.successRating >= successRating
          )
          const updated = [newMemory, ...filtered].slice(0, MAX_MEMORIES)
          return { memories: updated }
        })

        return id
      },

      rateMemory: (id, rating) =>
        set((state) => ({
          memories: state.memories.map((m) =>
            m.id === id ? { ...m, successRating: rating } : m
          ),
        })),

      deleteMemory: (id) =>
        set((state) => ({
          memories: state.memories.filter((m) => m.id !== id),
        })),

      incrementExecution: (id) =>
        set((state) => ({
          memories: state.memories.map((m) =>
            m.id === id ? { ...m, executionCount: m.executionCount + 1 } : m
          ),
        })),

      getAll: () => get().memories,
    }),
    {
      name: 'humanoid-memory-v1',
    }
  )
)
