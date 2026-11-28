// "Last read" time per conversation, kept on this device (there is no read-receipt column).
// Shared by the chat list and the sidebar unread badge.
const READ_KEY = 'financify.chat.lastRead'
export const READ_EVENT = 'financify-chat-read'

export function readMarks() {
  try { return JSON.parse(localStorage.getItem(READ_KEY) || '{}') } catch { return {} }
}

export function writeMarks(marks) {
  try { localStorage.setItem(READ_KEY, JSON.stringify(marks)) } catch {}
  // let the sidebar badge update right away (the storage event only fires in other tabs)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(READ_EVENT))
}
