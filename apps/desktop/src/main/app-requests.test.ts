import { describe, expect, it } from 'vitest'
import { parseAppRequest } from './app-requests'

describe('hold requests from Home', () => {
  it('accepts the three phases of a press', () => {
    for (const phase of ['start', 'end', 'cancel'] as const) expect(parseAppRequest({ kind: 'hold', phase })).toEqual({ kind: 'hold', phase })
  })

  it('rejects anything else a page could send', () => {
    expect(() => parseAppRequest({ kind: 'hold', phase: 'forever' })).toThrow('Invalid hold phase.')
    expect(() => parseAppRequest({ kind: 'hold' })).toThrow('Invalid hold phase.')
    expect(() => parseAppRequest({ kind: 'hold', phase: 'start', question: 'x' })).toThrow('Unknown request field.')
  })
})
