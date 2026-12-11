import { describe, expect, it } from 'vitest'
import type { HistoryTurn } from '../shared/app'
import { UnreadTracker } from './unread'

function turn(id: string, patch: Partial<HistoryTurn> = {}): HistoryTurn {
  return { id, conversationId: 'c', created: 0, mode: 'voice', question: 'q', answer: 'a', state: 'complete', error: null, scene: { version: 1, beats: [] }, screenContextUsed: false, ...patch }
}

/** Runs one answer from start to finish and reports whether the notch would show it as unread. */
function answer(tracker: UnreadTracker, finished: HistoryTurn, homeFocused = false): boolean {
  tracker.update({ activeTurnId: finished.id, turns: [{ ...finished, state: 'interrupted', answer: '' }] }, homeFocused)
  return tracker.update({ activeTurnId: null, turns: [finished] }, homeFocused)
}

describe('UnreadTracker', () => {
  it('ignores a quick spoken answer, which was already heard', () => {
    expect(answer(new UnreadTracker(), turn('1'))).toBe(false)
  })

  it('marks a typed answer or one that did work as unread while Home is not in front', () => {
    expect(answer(new UnreadTracker(), turn('1', { mode: 'text' }))).toBe(true)
    expect(answer(new UnreadTracker(), turn('2', { scene: { version: 1, beats: [], steps: [{ label: 'Searched the web', state: 'done' }] } }))).toBe(true)
  })

  it('does not mark answers that failed, were stopped, or finished with Home in front', () => {
    expect(answer(new UnreadTracker(), turn('1', { mode: 'text', state: 'error' }))).toBe(false)
    expect(answer(new UnreadTracker(), turn('2', { mode: 'text', state: 'interrupted' }))).toBe(false)
    expect(answer(new UnreadTracker(), turn('3', { mode: 'text' }), true)).toBe(false)
  })

  it('clears once Home comes to the front or is opened from the notch', () => {
    const tracker = new UnreadTracker()
    expect(answer(tracker, turn('1', { mode: 'text' }))).toBe(true)
    expect(tracker.update({ activeTurnId: null, turns: [] }, false)).toBe(true)
    expect(tracker.update({ activeTurnId: null, turns: [] }, true)).toBe(false)
    expect(answer(tracker, turn('2', { mode: 'text' }))).toBe(true)
    tracker.seen()
    expect(tracker.update({ activeTurnId: null, turns: [] }, false)).toBe(false)
  })
})
