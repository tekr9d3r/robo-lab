'use client'
import { useMemoryStore } from '@/store/memoryStore'
import { useRobotStore } from '@/store/robotStore'
import { submitGoal } from '@/lib/brain/claudeBrain'

export function MemoryPanel() {
  const memories = useMemoryStore((s) => s.memories)
  const deleteMemory = useMemoryStore((s) => s.deleteMemory)
  const rateMemory   = useMemoryStore((s) => s.rateMemory)
  const incrementExecution = useMemoryStore((s) => s.incrementExecution)
  const brainStatus = useRobotStore((s) => s.brainStatus)

  const sorted = [...memories].sort((a, b) => b.executionCount - a.executionCount)

  async function replay(id: string, command: string) {
    if (brainStatus === 'thinking' || brainStatus === 'executing') return
    incrementExecution(id)
    await submitGoal(command)
  }

  if (memories.length === 0) {
    return (
      <div className="text-[10px] text-zinc-600 font-mono italic p-2 text-center">
        No memories yet — execute a command and rate it
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1 max-h-48 overflow-y-auto pr-1">
      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-0.5">
        Learned Movements ({memories.length})
      </div>
      {sorted.map((m) => (
        <div
          key={m.id}
          className="flex items-center gap-1.5 group bg-zinc-900/60 hover:bg-zinc-800/60 rounded px-2 py-1.5 border border-zinc-800 hover:border-zinc-700 transition-colors"
        >
          {/* Rating indicator */}
          <div
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{
              background: `hsl(${m.successRating * 120}, 70%, 50%)`,
            }}
          />

          {/* Command */}
          <button
            onClick={() => replay(m.id, m.command)}
            disabled={brainStatus === 'thinking' || brainStatus === 'executing'}
            className="flex-1 text-left text-[11px] text-zinc-300 font-mono truncate hover:text-white disabled:opacity-50"
            title={m.command}
          >
            {m.command}
          </button>

          {/* Execution count */}
          <span className="text-[9px] text-zinc-600 font-mono flex-shrink-0">
            ×{m.executionCount}
          </span>

          {/* Rate buttons */}
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
            <button
              onClick={() => rateMemory(m.id, 1.0)}
              title="Good movement"
              className="text-[10px] hover:text-green-400 transition-colors"
            >👍</button>
            <button
              onClick={() => rateMemory(m.id, 0.1)}
              title="Poor movement"
              className="text-[10px] hover:text-red-400 transition-colors"
            >👎</button>
            <button
              onClick={() => deleteMemory(m.id)}
              title="Delete"
              className="text-[10px] text-zinc-600 hover:text-red-400 transition-colors"
            >✕</button>
          </div>
        </div>
      ))}
    </div>
  )
}
