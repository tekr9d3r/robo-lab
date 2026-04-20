'use client'
import { useEffect, useState } from 'react'
import { useRobotStore } from '@/store/robotStore'

export function EducationalNote() {
  const note = useRobotStore((s) => s.lastEducationalNote)
  const [displayed, setDisplayed] = useState('')

  // Typewriter effect
  useEffect(() => {
    if (!note) return
    setDisplayed('')
    let i = 0
    const interval = setInterval(() => {
      setDisplayed(note.slice(0, i + 1))
      i++
      if (i >= note.length) clearInterval(interval)
    }, 18)
    return () => clearInterval(interval)
  }, [note])

  if (!note) return null

  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
        Educational Note
      </div>
      <div className="text-[11px] text-green-300/90 font-mono leading-relaxed bg-green-950/20 border border-green-900/30 rounded p-2">
        {displayed}
        {displayed.length < (note?.length ?? 0) && (
          <span className="opacity-70">▋</span>
        )}
      </div>
    </div>
  )
}
