"use client"

import { useState, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AccessibilityProvider, useAccessibility } from "@/contexts/accessibility-context"
import { ChatListScreen } from "@/components/chat/chat-list-screen"
import { ChatScreen } from "@/components/chat/chat-screen"
import { SettingsScreen } from "@/components/chat/settings-screen"
import { useSocket } from "@/hooks/use-socket"
import type { Conversation } from "@/components/chat/chat-list-item"
import type { Message } from "@/components/chat/chat-bubble"

type Screen = "list" | "chat" | "settings"

function VoiceBridgeApp() {
  const router = useRouter()
  const { isBlindMode, toggleMode, announceMessage } = useAccessibility()
  const { joinConversation, leaveConversation, sendMessage, onMessageReceived } = useSocket()
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [currentScreen, setCurrentScreen] = useState<Screen>("list")
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<Record<string, Message[]>>({})

  // Check authentication status and fetch conversations on mount
  useEffect(() => {
    const checkAuthAndFetchConversations = async () => {
      try {
        // Verify token with backend (cookies are sent automatically)
        const authRes = await fetch("/api/auth/check", {
          credentials: "include",
        })

        if (!authRes.ok) {
          setIsLoggedIn(false)
          router.push("/auth")
          return
        }

        const authData = await authRes.json()
        setIsLoggedIn(true)
        setCurrentUserId(authData.userId)

        // Fetch conversations
        const convRes = await fetch("/api/conversations/list", {
          credentials: "include",
        })

        if (convRes.ok) {
          const data = await convRes.json()
          setConversations(data.conversations || [])
        } else {
          console.error("Failed to fetch conversations")
        }

        // Extract user ID from auth response
        const userRes = await fetch("/api/auth/check", {
          credentials: "include",
        })
        if (userRes.ok) {
          const userData = await userRes.json()
          setCurrentUserId(userData.userId)
        }
      } catch (error) {
        console.error("Auth check failed:", error)
        setIsLoggedIn(false)
        router.push("/auth")
      }
    }

    checkAuthAndFetchConversations()

    // Set up Socket.io listener for real-time conversation updates
    const unsubscribe = onMessageReceived((receivedMessage: any) => {
      console.log('Message received via socket on home page:', receivedMessage)
      const convId = receivedMessage.conversationId
      
      // Format the received message properly
      // Note: For home page, we don't have currentUserId readily available,
      // so we rely on the isSent flag from the message itself or check if it's already in our sent messages
      const formattedMessage: Message = {
        id: receivedMessage.id,
        content: receivedMessage.content,
        senderName: receivedMessage.senderName || 'Unknown',
        timestamp: receivedMessage.timestamp ? (typeof receivedMessage.timestamp === 'string' ? new Date(receivedMessage.timestamp) : receivedMessage.timestamp) : new Date(),
        isSent: receivedMessage.isSent === true, // Only true if explicitly marked as sent
        isRead: receivedMessage.isRead,
      }
      
      setMessages((prev) => {
        // Avoid duplicates
        const existingMessages = prev[convId] || []
        if (existingMessages.some((msg) => msg.id === formattedMessage.id)) {
          return prev
        }
        return {
          ...prev,
          [convId]: [...existingMessages, formattedMessage],
        }
      })

      // Refresh conversation list to update last message
      const refreshConversations = async () => {
        try {
          const convRes = await fetch("/api/conversations/list", {
            credentials: "include",
          })
          if (convRes.ok) {
            const convData = await convRes.json()
            setConversations(convData.conversations || [])
          }
        } catch (error) {
          console.error("Failed to refresh conversations:", error)
        }
      }
      refreshConversations()
    })

    return () => {
      unsubscribe?.()
    }
  }, [router, onMessageReceived])

  const handleSelectConversation = useCallback(async (id: string) => {
    setSelectedConversationId(id)
    setCurrentScreen("chat")
    
    // Join the conversation room for real-time updates
    joinConversation(id)
    
    const conversation = conversations.find((c) => c.id === id)
    if (conversation) {
      announceMessage(`Opening chat with ${conversation.contactName}`)
    }

    // Fetch messages for this conversation
    try {
      const res = await fetch(`/api/conversations/${id}/messages`, {
        credentials: "include",
      })

      if (res.ok) {
        const data = await res.json()
        
        // Format messages for ChatBubble component
        const formattedMessages: Message[] = (data.messages || []).map((msg: any) => ({
          id: msg.id || msg._id,
          content: msg.text || msg.content,
          senderName: msg.senderName || 'Unknown',
          timestamp: typeof msg.createdAt === 'string' ? new Date(msg.createdAt) : msg.createdAt,
          isSent: msg.isSent || false,
          isRead: msg.isRead,
        }))

        setMessages((prev) => ({
          ...prev,
          [id]: formattedMessages,
        }))
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error)
    }
  }, [conversations, announceMessage, joinConversation])

  const handleBack = useCallback(() => {
    if (selectedConversationId) {
      leaveConversation(selectedConversationId)
    }
    setCurrentScreen("list")
    setSelectedConversationId(null)
    announceMessage("Returned to conversation list")
  }, [announceMessage, selectedConversationId, leaveConversation])

  const handleSettings = useCallback(() => {
    setCurrentScreen("settings")
    announceMessage("Opened settings")
  }, [announceMessage])

  const handleAddContact = useCallback(() => {
    router.push("/contacts/add")
    announceMessage("Opening add contact page")
  }, [router, announceMessage])

  const handleSendMessage = useCallback(async (content: string) => {
    if (!selectedConversationId) return

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          conversationId: selectedConversationId,
          text: content,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        
        // Add message to local state with proper formatting
        const newMessage: Message = {
          id: data.message.id || data.message._id,
          content: data.message.text,
          senderName: data.message.senderName || 'You',
          timestamp: typeof data.message.createdAt === 'string' ? new Date(data.message.createdAt) : data.message.createdAt,
          isSent: true,
          isRead: false,
        }

        // Add to local messages state
        setMessages((prev) => ({
          ...prev,
          [selectedConversationId]: [...(prev[selectedConversationId] || []), newMessage],
        }))

        announceMessage("Message sent")

        // Emit message through Socket.io to broadcast to all clients
        sendMessage(selectedConversationId, {
          id: newMessage.id,
          content: newMessage.content,
          senderName: newMessage.senderName,
          timestamp: newMessage.timestamp,
          senderId: currentUserId, // Include current user ID so other clients know this was sent by this user
          isSent: true,
          conversationId: selectedConversationId,
        })

        // Refresh conversation list to update last message
        const convRes = await fetch("/api/conversations/list", {
          credentials: "include",
        })
        if (convRes.ok) {
          const convData = await convRes.json()
          setConversations(convData.conversations || [])
        }
      } else {
        console.error('Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }, [selectedConversationId, announceMessage, sendMessage])

  return (
    <div className="h-screen w-full max-w-md mx-auto bg-background">
      {isLoggedIn === null && (
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      )}

      {isLoggedIn && currentScreen === "list" && (
        <ChatListScreen
          conversations={conversations}
          onSelectConversation={handleSelectConversation}
          onSettings={handleSettings}
          onAddContact={handleAddContact}
          isBlindMode={isBlindMode}
        />
      )}

      {isLoggedIn && currentScreen === "chat" && selectedConversationId && (
        <ChatScreen
          contactName={conversations.find((c) => c.id === selectedConversationId)?.contactName || "Unknown"}
          messages={messages[selectedConversationId] || []}
          onBack={handleBack}
          onSendMessage={handleSendMessage}
          isBlindMode={isBlindMode}
        />
      )}

      {isLoggedIn && currentScreen === "settings" && (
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
