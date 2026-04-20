import { addController, removeController, getLatestState } from '@/lib/sse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  let controller: ReadableStreamDefaultController

  const stream = new ReadableStream({
    start(c) {
      controller = c

      // Send current state immediately on connect
      const initial = `data: ${JSON.stringify(getLatestState())}\n\n`
      c.enqueue(new TextEncoder().encode(initial))

      addController(c)
    },
    cancel() {
      removeController(controller)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
