'use client'
import { useRobotStore } from '@/store/robotStore'

export function CommandHistory() {
  const history = useRobotStore((s) => s.commandHistory)

  if (history.length === 0) {
    return (
      <div className="text-[10px] text-zinc-600 font-mono italic text-center p-2">
        No commands yet
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-0.5 max-h-36 overflow-y-auto pr-1">
      {history.map((entry) => (
        <div key={entry.id} className="flex items-start gap-2 py-0.5">
          <span className={`text-[9px] font-mono flex-shrink-0 mt-0.5 ${
            entry.status === 'complete' ? 'text-green-500' :
            entry.status === 'failed'   ? 'text-red-500'   :
                                          'text-yellow-400'
          }`}>
            {entry.status === 'complete' ? '✓' : entry.status === 'failed' ? '✕' : '…'}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-zinc-300 font-mono truncate">
              {entry.command}
            </div>
            <div className="text-[9px] text-zinc-600 font-mono">
              {new Date(entry.timestamp).toLocaleTimeString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
