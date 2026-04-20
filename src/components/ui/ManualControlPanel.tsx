'use client'
import { useState, useEffect, useRef } from 'react'
import { jogJoint } from '@/lib/physics/motorController'
import type { JointName } from '@/lib/constants/jointLimits'

const STEP = 0.035 // rad per 50 ms tick

type JogDef = { joint: JointName; label: string; negKey: string; posKey: string }

const JOGS: JogDef[] = [
  { joint: 'baseRotate', label: 'Base',     negKey: 'q', posKey: 'e' },
  { joint: 'shoulder',   label: 'Shoulder', negKey: 's', posKey: 'w' },
  { joint: 'elbow',      label: 'Elbow',    negKey: 'f', posKey: 'r' },
  { joint: 'wrist',      label: 'Wrist',    negKey: 'g', posKey: 't' },
]

// key → { joint, sign }
const KEY_MAP: Record<string, { joint: JointName; sign: number }> = {
  q: { joint: 'baseRotate', sign: -1 },
  e: { joint: 'baseRotate', sign: +1 },
  w: { joint: 'shoulder',   sign: +1 },
  s: { joint: 'shoulder',   sign: -1 },
  r: { joint: 'elbow',      sign: +1 },
  f: { joint: 'elbow',      sign: -1 },
  t: { joint: 'wrist',      sign: +1 },
  g: { joint: 'wrist',      sign: -1 },
  c: { joint: 'leftFinger', sign: -1 }, // close
  v: { joint: 'leftFinger', sign: +1 }, // open
}

function isTyping() {
  const el = document.activeElement
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
}

export function ManualControlPanel() {
  const [open, setOpen] = useState(false)
  // Tracks which virtual "keys" are currently held (keyboard or button)
  const held = useRef(new Set<string>())

  // Single effect: keyboard listeners + tick loop, all in one closure.
  // Runs whenever `open` changes. Everything is cleaned up on exit.
  useEffect(() => {
    if (!open) {
      held.current.clear()
      return
    }

    function onKeyDown(e: KeyboardEvent) {
      if (isTyping()) return
      const k = e.key.toLowerCase()
      if (KEY_MAP[k]) {
        e.preventDefault()
        held.current.add(k)
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      held.current.delete(e.key.toLowerCase())
    }

    const interval = setInterval(() => {
      held.current.forEach((k) => {
        const m = KEY_MAP[k]
        if (m) jogJoint(m.joint, m.sign * STEP)
      })
    }, 50)

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    return () => {
      clearInterval(interval)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      held.current.clear()
    }
  }, [open])

  function pressBtn(key: string)   { held.current.add(key) }
  function releaseBtn(key: string) { held.current.delete(key) }

  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500 hover:text-zinc-300 transition-colors"
      >
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full transition-colors ${open ? 'bg-green-500' : 'bg-zinc-700'}`} />
          Manual Control
        </div>
        <span className="text-zinc-700">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-1">
          {JOGS.map(({ joint, label, negKey, posKey }) => (
            <Row key={joint} label={label}
              negHint={negKey.toUpperCase()} posHint={posKey.toUpperCase()}
              onNegStart={() => pressBtn(negKey)} onNegEnd={() => releaseBtn(negKey)}
              onPosStart={() => pressBtn(posKey)} onPosEnd={() => releaseBtn(posKey)}
            />
          ))}

          {/* Gripper row */}
          <Row label="Grip"
            negHint="C" posHint="V"
            negLabel="close" posLabel="open"
            negColor="amber" posColor="amber"
            onNegStart={() => pressBtn('c')} onNegEnd={() => releaseBtn('c')}
            onPosStart={() => pressBtn('v')} onPosEnd={() => releaseBtn('v')}
          />

          <div className="mt-1 pt-1.5 border-t border-zinc-800 grid grid-cols-2 gap-x-2 text-[9px] font-mono text-zinc-700">
            <span>Q/E — base</span>    <span>W/S — shoulder</span>
            <span>R/F — elbow</span>   <span>T/G — wrist</span>
            <span>C/V — grip</span>    <span>0 — reset pose</span>
          </div>
        </div>
      )}
    </div>
  )
}

function Row({
  label,
  negHint, posHint,
  negLabel, posLabel,
  negColor = 'green', posColor = 'green',
  onNegStart, onNegEnd,
  onPosStart, onPosEnd,
}: {
  label: string
  negHint: string; posHint: string
  negLabel?: string; posLabel?: string
  negColor?: 'green' | 'amber'; posColor?: 'green' | 'amber'
  onNegStart: () => void; onNegEnd: () => void
  onPosStart: () => void; onPosEnd: () => void
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-mono text-zinc-500 w-14 flex-shrink-0">{label}</span>
      <Btn hint={negHint} label={negLabel ?? '−'} color={negColor} onStart={onNegStart} onEnd={onNegEnd} />
      <Btn hint={posHint} label={posLabel ?? '+'} color={posColor} onStart={onPosStart} onEnd={onPosEnd} />
    </div>
  )
}

function Btn({
  hint, label, color,
  onStart, onEnd,
}: {
  hint: string; label: string; color: 'green' | 'amber'
  onStart: () => void; onEnd: () => void
}) {
  const cls = color === 'amber'
    ? 'border-amber-900 text-amber-600 hover:border-amber-700 hover:text-amber-300 active:bg-amber-900/40'
    : 'border-zinc-700 text-zinc-500 hover:border-green-700 hover:text-green-300 active:bg-green-900/40'

  return (
    <button
      className={`flex-1 flex items-center justify-center gap-1 text-[10px] font-mono px-1 py-1 rounded border select-none transition-colors cursor-pointer ${cls}`}
      onMouseDown={onStart}
      onMouseUp={onEnd}
      onMouseLeave={onEnd}
      onTouchStart={(e) => { e.preventDefault(); onStart() }}
      onTouchEnd={onEnd}
      onTouchCancel={onEnd}
    >
      <span className="text-[8px] opacity-60">[{hint}]</span>
      <span>{label}</span>
    </button>
  )
}
