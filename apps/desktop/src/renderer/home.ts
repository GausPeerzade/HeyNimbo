import { button, element, icon, isSnapshot, request } from './app-dom'
import type { AppSnapshot, Conversation, SearchHit } from '../shared/app'
import { TurnTranscript } from './turn-transcript'
import { ConversationSearch } from './conversation-search'
import logo from '../../build/brand/logo.png?url'
import darkLogo from '../../build/brand/logo-dark.png?url'

const search = document.getElementById('search') as HTMLInputElement
const question = document.getElementById('question') as HTMLTextAreaElement
const transcript = document.getElementById('transcript')!
const conversations = document.getElementById('conversations')!
const title = document.getElementById('title')!
const renameForm = document.getElementById('rename-form') as HTMLFormElement
const rename = document.getElementById('rename') as HTMLInputElement
let snapshot: AppSnapshot | undefined
let emptyKey = '', renderedId: string | null = null, renameId = ''
/** The conversation the composer's text belongs to; kept in step on every snapshot, whatever view is showing. */
let composerId: string | null = null
const drafts = new Map<string, string>(), scrollPositions = new Map<string, number>()
const time = (date: number): string => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date)
const turnTranscript = new TurnTranscript(transcript, text => { if (!snapshot?.busy) void request({ kind: 'ask', question: text }) })
const jump = document.getElementById('jump') as HTMLButtonElement
/** Offered whenever the newest messages are out of view, so a long answer never streams unseen. */
function updateJump(): void { jump.hidden = transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 100 }
transcript.addEventListener('scroll', updateJump, { passive: true })
jump.onclick = () => {
  transcript.scrollTo({ top: transcript.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  // The button hides once the bottom is in view, so keep keyboard focus somewhere real.
  transcript.focus({ preventScroll: true })
}

function row(c: Conversation, hit?: SearchHit): HTMLButtonElement {
  const node = button('', () => { void request({ kind: 'open', id: c.id, turnId: hit?.turnId }) }, 'conversation')
  node.setAttribute('aria-current', String(c.id === snapshot?.currentId)); node.dataset.id = c.id
  node.append(element('span', 'row-title', c.title), element('time', '', time(c.updated)), element('span', 'preview', hit?.snippet ?? c.preview ?? 'No questions yet'))
  node.oncontextmenu = event => { event.preventDefault(); void request({ kind: 'contextMenu', id: c.id }) }
  node.onkeydown = event => { if (event.key === 'F10' && event.shiftKey) { event.preventDefault(); void request({ kind: 'contextMenu', id: c.id }) } }
  return node
}
function renderSidebar(): void {
  if (!snapshot || search.value.trim()) return
  const focused = (document.activeElement as HTMLElement)?.dataset.id
  conversations.replaceChildren()
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0)
  const groups = new Map<string, Conversation[]>()
  for (const c of snapshot.conversations) {
    const days = (midnight.getTime() - c.updated) / 86400000
    const group = c.pinned ? 'Pinned' : days < 0 ? 'Today' : days < 1 ? 'Yesterday' : days < 7 ? 'Previous 7 days' : 'Older'
    groups.set(group, [...groups.get(group) ?? [], c])
  }
  for (const group of ['Pinned', 'Today', 'Yesterday', 'Previous 7 days', 'Older']) {
    const items = groups.get(group); if (!items?.length) continue
    conversations.append(element('h2', '', group), ...items.map(c => row(c)))
  }
  if (focused) [...conversations.querySelectorAll<HTMLButtonElement>('button')].find(b => b.dataset.id === focused)?.focus()
}
function renderTranscript(s: AppSnapshot): void {
  const nearBottom = transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 100
  const oldScroll = transcript.scrollTop
  const changedConversation = renderedId !== s.currentId
  if (changedConversation) {
    if (renderedId) scrollPositions.set(renderedId, oldScroll)
    renderedId = s.currentId
    turnTranscript.clear(); transcript.replaceChildren(); emptyKey = ''
  }
  const key = `${s.keyPresent}:${s.connection?.answerVision}`
  if (!s.turns.length && emptyKey !== key) {
    turnTranscript.clear(); transcript.replaceChildren(); emptyKey = key
    const empty = element('section', s.keyPresent ? 'empty' : 'empty connection-needed')
    const picture = element('picture'), source = element('source'), image = element('img')
    source.media = '(prefers-color-scheme: dark)'; source.srcset = darkLogo
    image.src = logo; image.alt = ''; image.width = 80; image.height = 80; picture.append(source, image)
    empty.append(picture, element('h2', '', !s.keyPresent ? 'Connect a provider to start' : s.connection?.answerVision === false ? 'Ask anything' : 'Ask about your screen'))
    if (!s.keyPresent) empty.append(button('Connect', () => { void request({ kind: 'settings', category: 'Connection' }) }, 'primary'))
    transcript.append(empty)
  }
  if (s.turns.length) {
    if (emptyKey) { transcript.replaceChildren(); emptyKey = '' }
    turnTranscript.render(s.turns, s.activeTurnId)
  }
  requestAnimationFrame(() => { transcript.scrollTop = changedConversation ? scrollPositions.get(s.currentId ?? '') ?? 0 : nearBottom ? transcript.scrollHeight : oldScroll; updateJump() })
}
function syncComposer(s: AppSnapshot): void {
  if (composerId === s.currentId) return
  if (composerId) drafts.set(composerId, question.value)
  question.value = drafts.get(s.currentId ?? '') ?? ''
  composerId = s.currentId
  attachments = []; renderAttachments()
}
function render(s: AppSnapshot): void {
  snapshot = s
  syncComposer(s)
  title.textContent = s.conversations.find(c => c.id === s.currentId)?.title ?? 'New conversation'
  renderSidebar(); renderTranscript(s)
  document.getElementById('stop')!.hidden = !s.busy
  document.getElementById('send')!.hidden = s.busy || !s.keyPresent
  // A text-only model is the one case worth saying: it cannot see or draw.
  const textOnly = s.connection?.answerVision === false
  question.placeholder = textOnly ? 'Ask anything…' : 'Ask about your screen…'
  if (!holding) document.getElementById('speak-hint')!.textContent = textOnly ? 'This model can’t see your screen' : 'Hold Control + Option to speak'
  talk.hidden = !s.keyPresent || !s.connection || s.connection.voice === 'unavailable'
  document.getElementById('feedback')!.textContent = s.status
  document.getElementById('saving')!.textContent = !s.saved ? 'Not saved' : s.settings.retention === 'forever' ? '' : `Kept ${s.settings.retention} days`
}
const conversationSearch = new ConversationSearch(
  () => search.value,
  async query => await request({ kind: 'search', query }) as SearchHit[] | undefined,
  hits => {
    if (!hits) { renderSidebar(); return }
    if (!snapshot) return
    conversations.replaceChildren(element('h2', '', 'Search results'))
    for (const hit of hits) {
      const c = snapshot.conversations.find(c => c.id === hit.conversationId) ?? { id: hit.conversationId, title: hit.title, created: hit.updated, updated: hit.updated, pinned: false, archived: false, preview: hit.snippet }
      conversations.append(row(c, hit))
    }
    if (!hits.length) conversations.append(element('p', 'no-results', 'No matches'), button('Clear search', () => { clearSearch(); search.focus() }))
  },
)
function clearSearch(): void { search.value = ''; conversationSearch.changed() }
search.oninput = () => conversationSearch.changed()
question.oninput = () => { drafts.set(composerId ?? '', question.value) }
/** Files to send with the next question, by path; the agent reads them with its file tools. */
let attachments: string[] = []
const MAX_ATTACHMENTS = 8
const attachmentList = document.getElementById('attachments')!
function renderAttachments(): void {
  attachmentList.replaceChildren(...attachments.map(path => {
    const name = path.split('/').pop() || path
    const item = element('li', 'attachment'), label = element('span', 'attachment-name', name)
    label.title = path
    const remove = button('×', () => { attachments = attachments.filter(other => other !== path); renderAttachments(); question.focus() }, 'attachment-remove')
    remove.setAttribute('aria-label', `Remove ${name}`)
    item.append(label, remove)
    return item
  }))
  attachmentList.hidden = attachments.length === 0
}
/** Dropped or pasted files attach by path; a pasted PNG or JPEG with no file is saved first. */
async function attachFiles(files: File[]): Promise<void> {
  const paths: string[] = []
  for (const file of files) {
    const path = window.heynimboApp.pathForFile(file)
    if (path) { paths.push(path); continue }
    if (!/^image\/(png|jpeg)$/.test(file.type)) continue
    const saved = await request({ kind: 'saveAttachment', name: file.name, data: new Uint8Array(await file.arrayBuffer()) })
    if (saved && typeof saved === 'object' && 'path' in saved && typeof saved.path === 'string') paths.push(saved.path)
  }
  for (const path of paths) if (!attachments.includes(path) && attachments.length < MAX_ATTACHMENTS) attachments.push(path)
  if (paths.length > MAX_ATTACHMENTS) document.getElementById('feedback')!.textContent = `Up to ${MAX_ATTACHMENTS} files can be attached to one question.`
  renderAttachments()
}
const withAttachments = (value: string, files: string[]): string => files.length ? `${value.trimEnd()}\n\nAttached files:\n${files.map(path => `- ${path}`).join('\n')}` : value
const composerArea = document.querySelector('.composer-area') as HTMLElement
const carriesFiles = (event: DragEvent): boolean => Boolean(event.dataTransfer?.types.includes('Files'))
// The whole window takes a drop, so a file never opens in place of Home.
window.addEventListener('dragover', event => { if (!carriesFiles(event)) return; event.preventDefault(); event.dataTransfer!.dropEffect = 'copy'; composerArea.classList.add('dropping') })
window.addEventListener('dragleave', event => { if (!event.relatedTarget) composerArea.classList.remove('dropping') })
window.addEventListener('drop', event => {
  if (!carriesFiles(event)) return
  event.preventDefault(); composerArea.classList.remove('dropping')
  void attachFiles([...event.dataTransfer!.files]); question.focus()
})
question.addEventListener('paste', event => {
  const files = [...(event.clipboardData?.files ?? [])]
  if (!files.length) return
  event.preventDefault(); void attachFiles(files)
})
async function ask(): Promise<void> {
  // Send exactly what is visible, for the conversation it belongs to.
  const value = question.value, conversation = composerId, files = [...attachments]
  if (snapshot?.busy || !value.trim()) return
  const result = await request({ kind: 'ask', question: withAttachments(value, files) })
  // Clear only the composer that still shows the sent question in the conversation it was sent from.
  if (result && typeof result === 'object' && 'accepted' in result && result.accepted) {
    if (composerId === conversation && question.value === value) { question.value = ''; attachments = attachments.filter(path => !files.includes(path)); renderAttachments() }
    drafts.delete(conversation ?? '')
  }
}
document.getElementById('composer')!.onsubmit = event => { event.preventDefault(); void ask() }
question.onkeydown = event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); void ask() } }
for (const id of ['new', 'new-top']) document.getElementById(id)!.onclick = () => { void request({ kind: 'new' }); question.focus() }
document.getElementById('new-top')!.append(icon('plus'))
document.getElementById('toggle')!.append(icon('sidebar'))
document.getElementById('send')!.append(icon('send'))
/** Hold to speak, like holding Control + Option: press to listen, release to ask, Escape or leaving cancels. */
const talk = document.getElementById('talk') as HTMLButtonElement
talk.append(icon('voice'))
let holding: 'pointer' | 'key' | undefined
function startHold(by: 'pointer' | 'key'): void {
  if (holding) return
  holding = by
  talk.classList.add('holding'); talk.setAttribute('aria-pressed', 'true')
  document.getElementById('speak-hint')!.textContent = 'Listening… release to ask'
  void request({ kind: 'hold', phase: 'start' })
}
function endHold(phase: 'end' | 'cancel'): void {
  if (!holding) return
  holding = undefined
  talk.classList.remove('holding'); talk.setAttribute('aria-pressed', 'false')
  if (snapshot) render(snapshot)
  void request({ kind: 'hold', phase })
}
talk.addEventListener('pointerdown', event => { if (event.button !== 0) return; event.preventDefault(); talk.setPointerCapture(event.pointerId); startHold('pointer') })
talk.addEventListener('pointerup', () => { if (holding === 'pointer') endHold('end') })
talk.addEventListener('pointercancel', () => { if (holding === 'pointer') endHold('cancel') })
talk.addEventListener('lostpointercapture', () => { if (holding === 'pointer') endHold('end') })
talk.addEventListener('keydown', event => {
  if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) { event.preventDefault(); startHold('key') }
  else if (event.key === 'Escape' && holding) { event.preventDefault(); event.stopPropagation(); endHold('cancel') }
})
talk.addEventListener('keyup', event => { if ((event.key === ' ' || event.key === 'Enter') && holding === 'key') { event.preventDefault(); endHold('end') } })
talk.addEventListener('blur', () => endHold('cancel'))
talk.addEventListener('contextmenu', event => event.preventDefault())
document.getElementById('toggle')!.onclick = () => { document.body.classList.toggle(innerWidth <= 800 ? 'sidebar-open' : 'sidebar-hidden') }
document.getElementById('settings')!.onclick = () => { void request({ kind: 'settings' }) }
document.getElementById('stop')!.onclick = () => { void request({ kind: 'stop' }) }
renameForm.onsubmit = event => { event.preventDefault(); void request({ kind: 'rename', id: renameId, title: rename.value }); renameForm.hidden = true; title.hidden = false }
document.onkeydown = event => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'f') { event.preventDefault(); document.body.classList.remove('sidebar-hidden'); document.body.classList.add('sidebar-open'); search.focus() }
  if (event.key === 'Escape' && !event.defaultPrevented) {
    if (snapshot?.busy) void request({ kind: 'stop' })
    else if (!renameForm.hidden) { renameForm.hidden = true; title.hidden = false; question.focus() }
    else if (search.value) { clearSearch(); question.focus() }
    else question.focus()
  }
}
window.heynimboApp.onSnapshot(render)
window.heynimboApp.onNavigate(navigation => {
  if (navigation.focusSearch) { document.body.classList.remove('sidebar-hidden'); document.body.classList.add('sidebar-open'); search.focus() }
  if (navigation.turnId) { requestAnimationFrame(() => document.getElementById(`turn-${navigation.turnId}`)?.scrollIntoView()) }
  if (navigation.renameId) { renameId = navigation.renameId; rename.value = title.textContent ?? ''; title.hidden = true; renameForm.hidden = false; rename.focus(); rename.select() }
})
void request({ kind: 'snapshot' }).then(value => { if (isSnapshot(value)) render(value) })
