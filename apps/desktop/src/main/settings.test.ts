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

describe('speaking speed setting', () => {
  it('defaults to the natural pace', () => {
    expect(DEFAULT_SETTINGS.speechRate).toBe(1)
    expect(parseSettings({}).speechRate).toBe(1)
  })

  it('accepts only the offered speeds', () => {
    for (const rate of [0.75, 1, 1.25, 1.5]) expect(parseSettings(complete({ speechRate: rate }), true).speechRate).toBe(rate)
    for (const rate of [0, 2, 1.1, '1']) expect(() => parseSettings(complete({ speechRate: rate }), true)).toThrow('Invalid speech rate.')
  })
})

describe('captions setting', () => {
  it('is on by default and must be a boolean', () => {
    expect(DEFAULT_SETTINGS.captions).toBe(true)
    expect(parseSettings(complete({ captions: false }), true).captions).toBe(false)
    expect(() => parseSettings(complete({ captions: 'yes' }), true)).toThrow('Invalid setting: captions.')
  })

  it('still rejects settings the app does not know', () => {
    expect(() => parseSettings(complete({ subtitles: true }), true)).toThrow('Unknown setting.')
  })
})
