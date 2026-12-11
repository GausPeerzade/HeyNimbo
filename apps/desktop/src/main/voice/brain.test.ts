import { describe, expect, it } from 'vitest'
import { styleNote } from './brain'

describe('styleNote', () => {
  it('adds nothing for the balanced default, so existing instructions are unchanged', () => {
    expect(styleNote('balanced')).toBe('')
    expect(styleNote(undefined)).toBe('')
  })

  it('names the style for brief and detailed answers, on its own paragraph', () => {
    expect(styleNote('brief')).toMatch(/^\n\nAnswer style: brief\./)
    expect(styleNote('detailed')).toMatch(/^\n\nAnswer style: detailed\./)
  })
})
