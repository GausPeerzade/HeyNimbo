import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { saveImageAttachment } from './attachments'

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
const folders: string[] = []
function folder(): string { const path = mkdtempSync(join(tmpdir(), 'heynimbo-attach-')); folders.push(path); return join(path, 'Attachments') }
afterEach(() => { for (const path of folders.splice(0)) rmSync(path, { recursive: true, force: true }) })

describe('saveImageAttachment', () => {
  it('saves a PNG or JPEG under a safe name with the right extension', () => {
    const at = new Date('2026-12-11T10:00:00.000Z')
    const png = saveImageAttachment(folder(), '../../etc/passwd screenshot.png', PNG, at)
    expect(basename(png)).toBe('2026-12-11T10-00-00-000Z-etc-passwd-screenshot.png')
    expect(readFileSync(png)).toEqual(Buffer.from(PNG))
    expect(saveImageAttachment(folder(), '', JPEG, at)).toMatch(/-image\.jpg$/)
  })

  it('stays inside its folder', () => {
    const target = folder()
    expect(dirname(saveImageAttachment(target, '../../x.png', PNG))).toBe(target)
  })

  it('refuses other file types, empty data and anything too large', () => {
    expect(() => saveImageAttachment(folder(), 'a.svg', new TextEncoder().encode('<svg/>'))).toThrow('Only PNG and JPEG')
    expect(() => saveImageAttachment(folder(), 'a.png', new Uint8Array())).toThrow('under 10 MB')
    const huge = new Uint8Array(10 * 1024 * 1024 + 1); huge.set(PNG)
    expect(() => saveImageAttachment(folder(), 'a.png', huge)).toThrow('under 10 MB')
  })
})
