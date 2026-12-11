import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, parseSettings } from './settings'

const complete = (patch: Record<string, unknown>): Record<string, unknown> => ({ ...DEFAULT_SETTINGS, ...patch })

describe('answer style setting', () => {
  it('defaults to balanced, including for settings files saved before it existed', () => {
    expect(DEFAULT_SETTINGS.answerStyle).toBe('balanced')
    expect(parseSettings({ voice: 'cedar' }).answerStyle).toBe('balanced')
  })

  it('accepts each style and rejects anything else', () => {
    for (const style of ['brief', 'balanced', 'detailed']) expect(parseSettings(complete({ answerStyle: style }), true).answerStyle).toBe(style)
    expect(() => parseSettings(complete({ answerStyle: 'verbose' }), true)).toThrow('Invalid answer style.')
    expect(() => parseSettings({ answerStyle: 3 })).toThrow('Invalid answer style.')
  })

  it('is required in a live update', () => {
    const { answerStyle: _, ...rest } = DEFAULT_SETTINGS
    expect(() => parseSettings(rest, true)).toThrow('Invalid answer style.')
  })
})
