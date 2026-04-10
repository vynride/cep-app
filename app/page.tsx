"use client"

import { useState, useCallback } from "react"
import { AccessibilityProvider, useAccessibility } from "@/contexts/accessibility-context"
import { ChatListScreen } from "@/components/chat/chat-list-screen"
import { ChatScreen } from "@/components/chat/chat-screen"
import { SettingsScreen } from "@/components/chat/settings-screen"
import type { Conversation } from "@/components/chat/chat-list-item"
import type { Message } from "@/components/chat/chat-bubble"

// Sample data with static timestamps to avoid hydration mismatch
const sampleConversations: Conversation[] = [
  {
    id: "1",
    contactName: "Sarah Johnson",
    lastMessage: "That sounds great! Let me know when you arrive.",
    timestamp: new Date("2026-04-10T12:55:00Z"),
    unreadCount: 2,
  },
  {
    id: "2",
    contactName: "Mike Chen",
    lastMessage: "The meeting has been rescheduled to 3 PM",
    timestamp: new Date("2026-04-10T12:30:00Z"),
    unreadCount: 0,
  },
  {
    id: "3",
    contactName: "Emma Wilson",
    lastMessage: "Thanks for your help yesterday!",
    timestamp: new Date("2026-04-10T11:00:00Z"),
    unreadCount: 1,
  },
  {
    id: "4",
    contactName: "David Park",
    lastMessage: "See you tomorrow at the coffee shop",
    timestamp: new Date("2026-04-09T13:00:00Z"),
    unreadCount: 0,
  },
  {
    id: "5",
    contactName: "Lisa Martinez",
    lastMessage: "Happy birthday! Hope you have an amazing day!",
    timestamp: new Date("2026-04-08T13:00:00Z"),
    unreadCount: 0,
  },
]

const sampleMessages: Record<string, Message[]> = {
  "1": [
    {
      id: "m1",
      content: "Hey! Are you free this weekend?",
      timestamp: new Date("2026-04-10T12:00:00Z"),
      isSent: false,
      senderName: "Sarah Johnson",
    },
    {
      id: "m2",
      content: "Yes, I should be free Saturday afternoon. What did you have in mind?",
      timestamp: new Date("2026-04-10T12:05:00Z"),
      isSent: true,
      isRead: true,
    },
    {
      id: "m3",
      content: "I was thinking we could grab lunch and maybe catch that new movie everyone is talking about.",
      timestamp: new Date("2026-04-10T12:10:00Z"),
      isSent: false,
      senderName: "Sarah Johnson",
    },
    {
      id: "m4",
      content: "That sounds perfect! Which theater were you thinking?",
      timestamp: new Date("2026-04-10T12:15:00Z"),
      isSent: true,
      isRead: true,
    },
    {
      id: "m5",
      content: "The one downtown has the best sound system. Let us meet at noon?",
      timestamp: new Date("2026-04-10T12:50:00Z"),
      isSent: false,
      senderName: "Sarah Johnson",
    },
    {
      id: "m6",
      content: "That sounds great! Let me know when you arrive.",
      timestamp: new Date("2026-04-10T12:55:00Z"),
      isSent: false,
      senderName: "Sarah Johnson",
    },
  ],
  "2": [
    {
      id: "m1",
      content: "Hi Mike, just checking about the meeting time",
      timestamp: new Date("2026-04-10T12:00:00Z"),
      isSent: true,
      isRead: true,
    },
    {
      id: "m2",
      content: "The meeting has been rescheduled to 3 PM",
      timestamp: new Date("2026-04-10T12:30:00Z"),
      isSent: false,
      senderName: "Mike Chen",
    },
  ],
  "3": [
    {
      id: "m1",
      content: "Thanks for your help yesterday!",
      timestamp: new Date("2026-04-10T11:00:00Z"),
      isSent: false,
      senderName: "Emma Wilson",
    },
  ],
}

type Screen = "list" | "chat" | "settings"

function VoiceBridgeApp() {
  const { isBlindMode, toggleMode, announceMessage } = useAccessibility()
  const [currentScreen, setCurrentScreen] = useState<Screen>("list")
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Record<string, Message[]>>(sampleMessages)

  const handleSelectConversation = useCallback((id: string) => {
    setSelectedConversationId(id)
    setCurrentScreen("chat")
    const conversation = sampleConversations.find((c) => c.id === id)
    if (conversation) {
      announceMessage(`Opening chat with ${conversation.contactName}`)
    }
  }, [announceMessage])

  const handleBack = useCallback(() => {
    setCurrentScreen("list")
    setSelectedConversationId(null)
    announceMessage("Returned to conversation list")
  }, [announceMessage])

  const handleSettings = useCallback(() => {
    setCurrentScreen("settings")
    announceMessage("Opened settings")
  }, [announceMessage])

  const handleSendMessage = useCallback((content: string) => {
    if (!selectedConversationId) return

    const newMessage: Message = {
      id: `new-${Date.now()}`,
      content,
      timestamp: new Date(),
      isSent: true,
      isRead: false,
    }

    setMessages((prev) => ({
      ...prev,
      [selectedConversationId]: [...(prev[selectedConversationId] || []), newMessage],
    }))

    announceMessage("Message sent")
  }, [selectedConversationId, announceMessage])

  const selectedConversation = sampleConversations.find(
    (c) => c.id === selectedConversationId
  )

  return (
    <div className="h-screen w-full max-w-md mx-auto bg-background">
      {currentScreen === "list" && (
        <ChatListScreen
          conversations={sampleConversations}
          onSelectConversation={handleSelectConversation}
          onSettings={handleSettings}
          isBlindMode={isBlindMode}
        />
      )}

      {currentScreen === "chat" && selectedConversation && (
        <ChatScreen
          contactName={selectedConversation.contactName}
          messages={messages[selectedConversationId!] || []}
          onBack={handleBack}
          onSendMessage={handleSendMessage}
          isBlindMode={isBlindMode}
        />
      )}

      {currentScreen === "settings" && (
        <SettingsScreen
          onBack={handleBack}
          isBlindMode={isBlindMode}
          onToggleMode={toggleMode}
        />
      )}
    </div>
  )
}

export default function Page() {
  return (
    <AccessibilityProvider>
      <VoiceBridgeApp />
    </AccessibilityProvider>
  )
}
