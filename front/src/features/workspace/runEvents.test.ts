import { describe, expect, it, vi } from 'vitest'
import { subscribeRunEvents } from './runEvents'

describe('run event stream', () => {
  it('forwards progress and closes on terminal events', () => {
    const listeners: Record<string, (event: MessageEvent) => void> = {}
    const source = { addEventListener: (name: string, fn: (event: MessageEvent) => void) => { listeners[name] = fn }, close: vi.fn(), onerror: null }
    const phase = vi.fn(), draft = vi.fn(), done = vi.fn(), fallback = vi.fn()
    subscribeRunEvents('/events', { phase, draft, done, fallback }, () => source as unknown as EventSource)
    listeners.phase_changed({ data: JSON.stringify({ phase: 'generating' }) } as MessageEvent)
    expect(phase).toHaveBeenCalledWith('generating')
    listeners.draft({ data: JSON.stringify({ text: '正在输出' }) } as MessageEvent)
    expect(draft).toHaveBeenCalledWith('正在输出')
    listeners.completed({ data: '{}' } as MessageEvent)
    expect(done).toHaveBeenCalledOnce()
    expect(source.close).toHaveBeenCalledOnce()
    expect(fallback).not.toHaveBeenCalled()
  })
  it('falls back once on disconnect and cleans up', () => {
    const source = { addEventListener: vi.fn(), close: vi.fn(), onerror: null as null | (() => void) }
    const fallback = vi.fn()
    subscribeRunEvents('/events', { phase: vi.fn(), draft: vi.fn(), done: vi.fn(), fallback }, () => source as unknown as EventSource)
    source.onerror?.(); source.onerror?.()
    expect(fallback).toHaveBeenCalledOnce()
    expect(source.close).toHaveBeenCalledOnce()
  })
})
