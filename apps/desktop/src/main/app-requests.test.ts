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

describe('pasted images from Home', () => {
  it('accepts bytes with a name', () => {
    const data = new Uint8Array([1, 2, 3])
    expect(parseAppRequest({ kind: 'saveAttachment', name: 'image.png', data })).toEqual({ kind: 'saveAttachment', name: 'image.png', data })
  })

  it('rejects text in place of bytes, and extra fields', () => {
    expect(() => parseAppRequest({ kind: 'saveAttachment', name: 'a.png', data: 'iVBORw0' })).toThrow('under 10 MB')
    expect(() => parseAppRequest({ kind: 'saveAttachment', name: 'a.png', data: new Uint8Array(1), path: '/etc' })).toThrow('Unknown request field.')
  })
})
