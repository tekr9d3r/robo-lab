// Module-level SSE broadcaster.
// Works for MVP (single Node.js process). For multi-instance Vercel, replace with KV pub/sub.

type SSEPayload = Record<string, unknown>

// All connected SSE clients
const controllers = new Set<ReadableStreamDefaultController>()

// Latest known state (sent to new clients on connect)
let latestState: SSEPayload = { type: 'init', viewerCount: 0 }

export function addController(c: ReadableStreamDefaultController) {
  controllers.add(c)
  latestState = { ...latestState, viewerCount: controllers.size }
  broadcastStateUpdate(latestState)
}

export function removeController(c: ReadableStreamDefaultController) {
  controllers.delete(c)
  latestState = { ...latestState, viewerCount: controllers.size }
  broadcastStateUpdate(latestState)
}

export function getViewerCount() {
  return controllers.size
}

export function broadcastStateUpdate(payload: SSEPayload) {
  latestState = { ...latestState, ...payload, viewerCount: controllers.size }
  const encoded = new TextEncoder().encode(
    `data: ${JSON.stringify(latestState)}\n\n`
  )
  for (const controller of controllers) {
    try {
      controller.enqueue(encoded)
    } catch {
      controllers.delete(controller)
    }
  }
}

export function getLatestState() {
  return latestState
}
