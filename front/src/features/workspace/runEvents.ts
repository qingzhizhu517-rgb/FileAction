type Handlers = { phase: (phase: string) => void; draft: (text: string) => void; done: () => void; fallback: () => void }

/** Subscribe to committed run events. If the stream fails, the caller can poll. */
export function subscribeRunEvents(url: string, handlers: Handlers, create = (path: string) => new EventSource(path)): () => void {
  let source: EventSource
  try { source = create(url) } catch { queueMicrotask(handlers.fallback); return () => {} }
  let closed = false
  const close = () => { if (!closed) { closed = true; source.close() } }
  source.addEventListener('phase_changed', (event) => {
    if (closed) return
    try { const data = JSON.parse((event as MessageEvent).data); if (typeof data.phase === 'string') handlers.phase(data.phase) } catch { /* ignore invalid events */ }
  })
  source.addEventListener('draft', (event) => {
    if (closed) return
    try { const data = JSON.parse((event as MessageEvent).data); if (typeof data.text === 'string' && data.text.length <= 4000) handlers.draft(data.text) } catch { /* ignore invalid events */ }
  })
  for (const type of ['completed', 'succeeded', 'failed', 'cancelled', 'stale', 'interrupted', 'recovered']) {
    source.addEventListener(type, () => { if (!closed) { close(); handlers.done() } })
  }
  source.onerror = () => { if (!closed) { close(); handlers.fallback() } }
  return close
}
