import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** The largest pasted image saved for a question. */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

/** Saves a pasted image (PNG or JPEG only, checked by its bytes) into `folder` and returns its path.
 *  Pasted images have no file of their own, so the agent needs one it can read. */
export function saveImageAttachment(folder: string, name: string, data: Uint8Array, now = new Date()): string {
  if (data.byteLength === 0 || data.byteLength > MAX_ATTACHMENT_BYTES) throw new Error('Pasted images must be under 10 MB.')
  const png = data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47
  const jpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff
  if (!png && !jpeg) throw new Error('Only PNG and JPEG images can be pasted.')
  const stem = name.replace(/\.[^.]*$/, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'image'
  const stamp = now.toISOString().replace(/[:.]/g, '-')
  mkdirSync(folder, { recursive: true })
  const path = join(folder, `${stamp}-${stem}.${png ? 'png' : 'jpg'}`)
  writeFileSync(path, data, { flag: 'wx' })
  return path
}
