'use client'
import { useEffect, Suspense } from 'react'
import dynamic from 'next/dynamic'
import { useRobotStore } from '@/store/robotStore'
import { JointReadouts } from '@/components/ui/JointReadouts'
import { KeyframeTimeline } from '@/components/ui/KeyframeTimeline'
import { EducationalNote } from '@/components/ui/EducationalNote'
import { CommandHistory } from '@/components/ui/CommandHistory'

// Dynamic import to avoid SSR issues with Three.js/Rapier
const HumanoidScene = dynamic(
  () => import('@/components/scene/HumanoidScene').then((m) => ({ default: m.HumanoidScene })),
  { ssr: false, loading: () => <SceneLoader /> }
)

function SceneLoader() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-[#080808]">
      <div className="text-zinc-500 font-mono text-sm animate-pulse">
        Loading physics engine…
      </div>
    </div>
  )
}

function LiveBadge({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full">
      <span className="pulse-dot w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
      <span className="text-[11px] font-mono text-zinc-300">LIVE</span>
      <span className="text-[11px] font-mono text-zinc-500">{count} watching</span>
    </div>
  )
}

export default function LivePage() {
  const viewerCount = useRobotStore((s) => s.viewerCount)
  const setViewerCount = useRobotStore((s) => s.setViewerCount)
  const brainStatus = useRobotStore((s) => s.brainStatus)
  const setBrainStatus = useRobotStore((s) => s.setBrainStatus)

  // SSE subscription
  useEffect(() => {
    const es = new EventSource('/api/sse')
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.viewerCount !== undefined) setViewerCount(data.viewerCount)
        if (data.type === 'command') {
          setBrainStatus('executing')
        }
      } catch { /* ignore */ }
    }
    return () => es.close()
  }, [setViewerCount, setBrainStatus])

  return (
    <div className="h-screen w-screen flex flex-col bg-[#080808] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-900">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-zinc-200 font-bold">UNIT-7</span>
          <span className="text-[10px] text-zinc-600 font-mono">Physics AI Humanoid</span>
        </div>
        <div className="flex items-center gap-3">
          <LiveBadge count={viewerCount} />
          <span className="text-[10px] text-zinc-600 font-mono">Read-only view</span>
        </div>
      </div>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* 3D Canvas */}
        <div className="flex-1 min-w-0">
          <HumanoidScene />
        </div>

        {/* Right sidebar */}
        <div className="w-72 border-l border-zinc-900 flex flex-col gap-0 overflow-hidden">
          {/* Status */}
          <div className="px-3 pt-3 pb-2 border-b border-zinc-900">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                brainStatus === 'executing' ? 'bg-green-400 pulse-dot' :
                brainStatus === 'thinking'  ? 'bg-yellow-400 pulse-dot' :
                                              'bg-zinc-600'
              }`} />
              <span className="text-[11px] font-mono text-zinc-400 capitalize">
                {brainStatus === 'idle' ? 'Standing by' : brainStatus}
              </span>
            </div>
          </div>

          {/* Timeline */}
          <div className="px-3 py-2 border-b border-zinc-900">
            <KeyframeTimeline />
          </div>

          {/* Joint readouts */}
          <div className="px-3 py-2 border-b border-zinc-900 overflow-y-auto flex-1">
            <JointReadouts />
          </div>

          {/* Educational note */}
          <div className="px-3 py-2 border-b border-zinc-900">
            <EducationalNote />
          </div>

          {/* Command history */}
          <div className="px-3 py-2">
            <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-1">
              Command History
            </div>
            <CommandHistory />
          </div>
        </div>
      </div>
    </div>
  )
}
