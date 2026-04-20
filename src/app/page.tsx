'use client'
import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useRobotStore } from '@/store/robotStore'
import { requestBoxReset } from '@/components/scene/BoxArena'
import { CommandInput } from '@/components/ui/CommandInput'
import { JointReadouts } from '@/components/ui/JointReadouts'
import { KeyframeTimeline } from '@/components/ui/KeyframeTimeline'
import { EducationalNote } from '@/components/ui/EducationalNote'
import { MemoryPanel } from '@/components/ui/MemoryPanel'
import { CommandHistory } from '@/components/ui/CommandHistory'
import { VisionPanel } from '@/components/ui/VisionPanel'
import { ManualControlPanel } from '@/components/ui/ManualControlPanel'

// SSR-disabled — Three.js + Rapier WASM only runs in browser
const HumanoidScene = dynamic(
  () => import('@/components/scene/HumanoidScene').then((m) => ({ default: m.HumanoidScene })),
  { ssr: false, loading: () => <SceneLoader /> }
)

function SceneLoader() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-[#080808]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-zinc-500 font-mono text-xs">
          Loading physics engine…
        </div>
      </div>
    </div>
  )
}

function LiveBadge({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="pulse-dot w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
      <span className="text-[11px] font-mono text-zinc-400">LIVE</span>
      <a
        href="/live"
        target="_blank"
        className="text-[11px] font-mono text-zinc-600 hover:text-zinc-400 underline underline-offset-2 transition-colors"
      >
        share /live ↗
      </a>
    </div>
  )
}

type ToggleKey = 'showJointLabels' | 'showDebugWireframe' | 'showForceVectors' | 'showCoM'

function ToggleButton({ label, active, onToggle }: { label: string; active: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
        active
          ? 'bg-blue-900/40 border-blue-700 text-blue-300'
          : 'bg-zinc-900 border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-400'
      }`}
    >
      {label}
    </button>
  )
}

export default function OwnerPage() {
  const viewerCount = useRobotStore((s) => s.viewerCount)
  const setViewerCount = useRobotStore((s) => s.setViewerCount)
  const showCoM = useRobotStore((s) => s.showCoM)
  const showDebugWireframe = useRobotStore((s) => s.showDebugWireframe)
  const showJointLabels = useRobotStore((s) => s.showJointLabels)
  const toggle = useRobotStore((s) => s.toggle)
  const brainStatus = useRobotStore((s) => s.brainStatus)

  // Subscribe to SSE for viewer count
  useEffect(() => {
    const es = new EventSource('/api/sse')
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.viewerCount !== undefined) setViewerCount(data.viewerCount)
      } catch { /* ignore */ }
    }
    return () => es.close()
  }, [setViewerCount])

  // Keyboard shortcut: 0 = reset to rest pose (R is reserved for manual elbow control)
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === '0' && !e.metaKey && !e.ctrlKey) {
        const { clearPlan } = require('@/lib/physics/motorController')
        clearPlan()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div className="h-screen w-screen flex flex-col bg-[#080808] overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-900 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-blue-400 font-bold tracking-wider">UNIT-7</span>
          <span className="text-[10px] text-zinc-600 font-mono">Physics AI Humanoid · Lab Mode</span>
        </div>
        <div className="flex items-center gap-4">
          {/* Debug toggles */}
          <div className="flex items-center gap-1.5">
            <ToggleButton label="CoM" active={showCoM} onToggle={() => toggle('showCoM')} />
            <ToggleButton label="Wireframe" active={showDebugWireframe} onToggle={() => toggle('showDebugWireframe')} />
            <ToggleButton label="Labels" active={showJointLabels} onToggle={() => toggle('showJointLabels')} />
            <button
              onClick={requestBoxReset}
              className="text-[10px] font-mono px-2 py-0.5 rounded border transition-colors bg-zinc-900 border-amber-800 text-amber-500 hover:border-amber-600 hover:text-amber-300"
            >
              Reset Boxes
            </button>
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <LiveBadge count={viewerCount} />
        </div>
      </div>

      {/* ── Main area ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* 3D Canvas — takes remaining width */}
        <div className="flex-1 min-w-0">
          <HumanoidScene />
        </div>

        {/* ── Right panel ── */}
        <div className="w-80 border-l border-zinc-900 flex flex-col overflow-hidden flex-shrink-0">
          {/* Robot status bar */}
          <div className="px-3 pt-3 pb-2 border-b border-zinc-900 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  brainStatus === 'executing' ? 'bg-green-400 pulse-dot' :
                  brainStatus === 'thinking'  ? 'bg-yellow-400 pulse-dot' :
                  brainStatus === 'error'     ? 'bg-red-500'   :
                                                'bg-zinc-700'
                }`} />
                <span className="text-[11px] font-mono text-zinc-400">
                  {brainStatus === 'idle'      ? 'Standing by'       :
                   brainStatus === 'thinking'  ? 'AI processing…'    :
                   brainStatus === 'executing' ? 'Executing movement' :
                                                 'Error'}
                </span>
              </div>
              <span className="text-[10px] text-zinc-700 font-mono">
                Press 0 to reset
              </span>
            </div>
          </div>

          {/* Keyframe timeline */}
          <div className="px-3 py-2 border-b border-zinc-900 flex-shrink-0">
            <KeyframeTimeline />
          </div>

          {/* Joint readouts — scrollable */}
          <div className="px-3 py-2 border-b border-zinc-900 overflow-y-auto" style={{ maxHeight: '200px' }}>
            <JointReadouts />
          </div>

          {/* Manual control */}
          <div className="px-3 py-2 border-b border-zinc-900 flex-shrink-0">
            <ManualControlPanel />
          </div>

          {/* Educational note */}
          <div className="px-3 py-2 border-b border-zinc-900 flex-shrink-0">
            <EducationalNote />
          </div>

          {/* Vision panel */}
          <div className="px-3 py-2 border-b border-zinc-900 flex-shrink-0">
            <VisionPanel />
          </div>

          {/* Memory panel */}
          <div className="px-3 py-2 border-b border-zinc-900 flex-shrink-0">
            <MemoryPanel />
          </div>

          {/* Command history */}
          <div className="px-3 py-2 overflow-y-auto flex-1">
            <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-1">
              History
            </div>
            <CommandHistory />
          </div>

          {/* Command input — pinned to bottom */}
          <div className="px-3 pb-3 pt-2 border-t border-zinc-900 flex-shrink-0">
            <CommandInput />
          </div>
        </div>
      </div>
    </div>
  )
}
