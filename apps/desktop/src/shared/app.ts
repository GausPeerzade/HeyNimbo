import type { Mark } from './beats'
import type { ConnectionSettings, ConnectionSnapshot, ConnectionRequest } from './providers'

export type Retention = 0 | 7 | 30 | 90 | 'forever'
export type SpeakingVoice = 'marin' | 'cedar' | 'alloy' | 'coral'
/** How much HeyNimbo says per answer; added to the answer instructions. */
export type AnswerStyle = 'brief' | 'balanced' | 'detailed'
export const ANSWER_STYLES: readonly AnswerStyle[] = ['brief', 'balanced', 'detailed']
/** Speaking rate, as a multiple of the voice's natural pace. */
export type SpeechRate = 0.75 | 1 | 1.25 | 1.5
export const SPEECH_RATES: readonly SpeechRate[] = [0.75, 1, 1.25, 1.5]
export interface AppSettings {
  openAtLogin: boolean
  showMenuBar: boolean
  showNotch: boolean
  voice: SpeakingVoice
  muted: boolean
  /** Show each spoken sentence as text at the bottom of the screen. */
  captions: boolean
  speechRate: SpeechRate
  answerStyle: AnswerStyle
  saveHistory: boolean
  retention: Retention
  connection?: ConnectionSettings
  homeBounds?: { x: number; y: number; width: number; height: number }
}
export interface DrawingScene {
  version: 1
  beats: Array<{
    sentence?: string
    marks: Mark[]
    space: { frame: { x: number; y: number; width: number; height: number }; pixelWidth: number; pixelHeight: number }
  }>
  /** What the agent did while answering: searches, reads, edits and commands. */
  steps?: TurnStep[]
  /** Follow-up questions the answer offered, shown as buttons once it is done. */
  suggestions?: string[]
}
export interface TurnStep { label: string; state: 'running' | 'done' | 'failed' | 'stopped' }
export interface Conversation {
  id: string; title: string; created: number; updated: number; pinned: boolean; archived: boolean; preview: string
}
export interface HistoryTurn {
  id: string; conversationId: string; created: number; mode: 'voice' | 'text'; question: string; answer: string
  provider?: string; model?: string
  state: 'complete' | 'interrupted' | 'error'; error: string | null; scene: DrawingScene; screenContextUsed: boolean
}
export interface SearchHit { conversationId: string; turnId: string; title: string; snippet: string; updated: number }
export interface AppSnapshot {
  conversations: Conversation[]; currentId: string | null; turns: HistoryTurn[]; busy: boolean; activeTurnId: string | null
  status: string; settings: AppSettings; keyPresent: boolean; version: string; saved: boolean
  connection?: ConnectionSnapshot
  permissions: Record<'microphone' | 'screen' | 'input', string>
  /** Notch only: an answer is waiting in Home that the owner has not seen. */
  unread?: boolean
}
export type AppRequest =
  | { kind: 'snapshot' }
  | { kind: 'new' }
  | { kind: 'open'; id?: string; turnId?: string }
  | { kind: 'ask'; question: string }
  | { kind: 'stop' }
  | { kind: 'hold'; phase: 'start' | 'end' | 'cancel' }
  /** A pasted image with no file of its own; answered with the path it was saved to. */
  | { kind: 'saveAttachment'; name: string; data: Uint8Array }
  | { kind: 'search'; query: string }
  | { kind: 'contextMenu'; id: string }
  | { kind: 'rename'; id: string; title: string }
  | { kind: 'settings'; category?: string }
  | { kind: 'updateSettings'; settings: AppSettings }
  | { kind: 'deleteAll' }
  | { kind: 'replaceKey' }
  | { kind: 'connection'; request: ConnectionRequest }
  | { kind: 'permission'; permission: 'microphone' | 'screen' | 'input' }
export const AppChannels = { request: 'heynimbo:app-request', snapshot: 'heynimbo:app-snapshot', navigate: 'heynimbo:app-navigate', notch: 'heynimbo:notch-event' } as const

export type NotchEvent = { kind: 'hover'; over: boolean } | { kind: 'expanded'; expanded: boolean } | { kind: 'home'; id?: string } | { kind: 'new' } | { kind: 'stop' }
