'use client'
import { useState, useRef } from 'react'
import { useRobotStore } from '@/store/robotStore'
import { useMemoryStore } from '@/store/memoryStore'
import { submitGoal } from '@/lib/brain/claudeBrain'

export function CommandInput() {
  const [input, setInput] = useState('')
  const brainStatus = useRobotStore((s) => s.brainStatus)
  const brainError  = useRobotStore((s) => s.brainError)
  const saveMemory  = useMemoryStore((s) => s.saveMemory)
  const lastNote    = useRobotStore((s) => s.lastEducationalNote)
  const pendingId   = useRef<string | null>(null)
  const inputRef    = useRef<HTMLInputElement>(null)

  const busy = brainStatus === 'thinking' || brainStatus === 'executing'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const goal = input.trim()
    if (!goal || busy) return

    setInput('')
    try {
      const result = await submitGoal(goal)
      // Auto-save to memory with neutral rating
      pendingId.current = saveMemory({
        command: goal,
        keyframes: result.keyframes,
        totalDuration: result.total_duration,
        educationalNote: result.educational_note,
        successRating: 0.5,
      })
    } catch {
      // Error already set in store
    }
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={busy ? (brainStatus === 'thinking' ? 'Unit-7 is thinking…' : 'Executing movement…') : 'Command Unit-7… e.g. "wave hello" or "nod yes"'}
          disabled={busy}
          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 font-mono"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-700 disabled:opacity-50 text-white text-sm rounded-md font-mono transition-colors"
        >
          {brainStatus === 'thinking' ? '⟳' : 'Send'}
        </button>
      </form>

      {/* Status line */}
      <div className="flex items-center gap-2 min-h-[18px]">
        {brainStatus === 'thinking' && (
          <span className="text-xs text-blue-400 font-mono">
            <span className="pulse-dot inline-block w-2 h-2 rounded-full bg-blue-400 mr-2" />
            AI brain processing command…
          </span>
        )}
        {brainStatus === 'executing' && (
          <span className="text-xs text-green-400 font-mono">
            <span className="pulse-dot inline-block w-2 h-2 rounded-full bg-green-400 mr-2" />
            Executing movement sequence
          </span>
        )}
        {brainStatus === 'error' && (
          <span className="text-xs text-red-400 font-mono">✕ {brainError}</span>
        )}
        {brainStatus === 'idle' && (
          <span className="text-xs text-zinc-600 font-mono">Ready — type a command</span>
        )}
      </div>
    </div>
  )
}
