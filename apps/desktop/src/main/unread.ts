import type { AppSnapshot } from '../shared/app'

/** Decides when the notch shows that an answer is waiting in Home.
 *  A quick spoken answer has already been heard, so only typed questions and
 *  answers that did real work (searches, edits, commands) count. Bringing Home
 *  to the front marks everything as seen. */
export class UnreadTracker {
  private activeId: string | null = null
  private unread = false

  update(snapshot: Pick<AppSnapshot, 'activeTurnId' | 'turns'>, homeFocused: boolean): boolean {
    const finishedId = this.activeId !== snapshot.activeTurnId ? this.activeId : null
    this.activeId = snapshot.activeTurnId
    if (homeFocused) return this.unread = false
    const finished = finishedId ? snapshot.turns.find(turn => turn.id === finishedId) : undefined
    if (finished?.state === 'complete' && finished.answer && (finished.mode === 'text' || Boolean(finished.scene.steps?.length))) this.unread = true
    return this.unread
  }

  /** The owner opened Home from the notch. */
  seen(): void { this.unread = false }
}
