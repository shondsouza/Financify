"use client"
import FullPageChat from './FullPageChat'

// Opens straight into the chat list, like Telegram/WhatsApp.
export default function ChatPage({ currentUserId }) {
  return <FullPageChat currentUserId={currentUserId} />
}
