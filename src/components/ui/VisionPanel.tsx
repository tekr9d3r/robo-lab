'use client'
import { useState, useEffect, useCallback } from 'react'
import { liveBoxPositions } from '@/lib/physics/liveBoxPositions'
import { submitGoal } from '@/lib/brain/claudeBrain'
import { useRobotStore } from '@/store/robotStore'
import { useMemoryStore } from '@/store/memoryStore'

interface BoxEntry {
  id: string
  x: number
  y: number
  z: number
  held: boolean
  dist: number
}

export function VisionPanel() {
  const [boxes, setBoxes] = useState<BoxEntry[]>([])
  const brainStatus = useRobotStore((s) => s.brainStatus)
  const saveMemory  = useMemoryStore((s) => s.saveMemory)
  const busy = brainStatus === 'thinking' || brainStatus === 'executing'

  // Poll liveBoxPositions at 5 Hz
  useEffect(() => {
    function refresh() {
      const entries: BoxEntry[] = liveBoxPositions.map((b, i) => ({
        id: `Box-${String(i).padStart(2, '0')}`,
        x: b.x,
        y: b.y,
        z: b.z,
        held: b.held,
        dist: Math.sqrt(b.x * b.x + b.z * b.z),
      }))
      entries.sort((a, b) => a.dist - b.dist)
      setBoxes(entries.slice(0, 8))
    }
    refresh()
    const id = setInterval(refresh, 200)
    return () => clearInterval(id)
  }, [])

  const pickUp = useCallback(async (box: BoxEntry) => {
    const goal = `Pick up ${box.id} at position [${box.x.toFixed(2)}, ${box.y.toFixed(2)}, ${box.z.toFixed(2)}]`
    try {
      const result = await submitGoal(goal)
      saveMemory({
        command: goal,
        keyframes: result.keyframes,
        totalDuration: result.total_duration,
        educationalNote: result.educational_note,
        successRating: 0.5,
      })
    } catch { /* error shown in status bar */ }
  }, [saveMemory])

  return (
    <div>
      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block" />
        Vision — Nearest Boxes
      </div>
      <div className="flex flex-col gap-0.5">
        {boxes.map((box) => (
          <div
            key={box.id}
            className="flex items-center justify-between text-[10px] font-mono group"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                box.held ? 'bg-amber-400 pulse-dot' : 'bg-zinc-600'
              }`} />
              <span className="text-zinc-500">{box.id}</span>
              <span className="text-zinc-600 truncate">
                [{box.x.toFixed(1)},{box.y.toFixed(1)},{box.z.toFixed(1)}]
              </span>
              {box.held && <span className="text-amber-400">HELD</span>}
            </div>
            <button
              disabled={busy || box.held}
              onClick={() => pickUp(box)}
              className="ml-1 px-1.5 py-0.5 rounded border text-[9px] flex-shrink-0 transition-colors
                bg-zinc-900 border-zinc-700 text-zinc-500
                hover:border-cyan-700 hover:text-cyan-400
                disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Pick Up
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
