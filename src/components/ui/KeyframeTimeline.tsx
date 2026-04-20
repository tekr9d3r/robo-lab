'use client'
import { useEffect, useState } from 'react'
import { useRobotStore } from '@/store/robotStore'

export function KeyframeTimeline() {
  const activePlan = useRobotStore((s) => s.activePlan)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!activePlan) {
      setProgress(0)
      return
    }

    let raf: number
    function tick() {
      const elapsed = performance.now() - activePlan!.startTime
      const pct = Math.min(100, (elapsed / activePlan!.totalDuration) * 100)
      setProgress(pct)
      if (pct < 100) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [activePlan])

  if (!activePlan) return null

  const keyframes = activePlan.keyframes

  return (
    <div className="flex flex-col gap-1">
      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">
        Keyframe Timeline
      </div>

      {/* Plan description */}
      <div className="text-[10px] text-blue-300 font-mono leading-tight line-clamp-2">
        {activePlan.interpretation}
      </div>

      {/* Timeline bar */}
      <div className="relative h-4 bg-zinc-800 rounded overflow-hidden">
        {/* Progress fill */}
        <div
          className="absolute inset-y-0 left-0 bg-blue-900/60 transition-none"
          style={{ width: `${progress}%` }}
        />
        {/* Playhead */}
        <div
          className="absolute inset-y-0 w-px bg-blue-400"
          style={{ left: `${progress}%` }}
        />
        {/* Keyframe markers */}
        {keyframes.map((kf, i) => {
          const pct = (kf.time_ms / activePlan.totalDuration) * 100
          return (
            <div
              key={i}
              className="absolute inset-y-0 w-px bg-zinc-500"
              style={{ left: `${pct}%` }}
            >
              <div className="absolute -top-0.5 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-zinc-400" />
            </div>
          )
        })}
      </div>

      {/* Time display */}
      <div className="flex justify-between text-[9px] text-zinc-600 font-mono">
        <span>0ms</span>
        <span className="text-blue-400">{Math.round(progress * activePlan.totalDuration / 100)}ms</span>
        <span>{activePlan.totalDuration}ms</span>
      </div>
    </div>
  )
}
