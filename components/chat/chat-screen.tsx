"use client"

import { cn } from "@/lib/utils"
import { ChatHeader } from "./chat-header"
import { ChatBubble, type Message } from "./chat-bubble"
import { ChatInput } from "./chat-input"
import { useRef, useEffect } from "react"

interface ChatScreenProps {
  contactName: string
  messages: Message[]
  onBack: () => void
  onSendMessage: (content: string) => void
  isBlindMode?: boolean
}

export function ChatScreen({
  contactName,
  messages,
  onBack,
  onSendMessage,
  isBlindMode = false,
}: ChatScreenProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleReplay = (messageId: string) => {
    // In a real app, this would trigger text-to-speech
    const message = messages.find((m) => m.id === messageId)
    if (message && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(message.content)
      speechSynthesis.speak(utterance)
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <ChatHeader
        title={contactName}
        subtitle="Online"
        onBack={onBack}
        showCallButtons
        isBlindMode={isBlindMode}
      />

      {/* Skip to input link for keyboard users */}
      <a
        href="#chat-input-section"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to message input
      </a>

      {/* Messages area */}
      <main
        role="log"
        aria-label={`Chat with ${contactName}`}
        aria-live="polite"
        className={cn(
          "flex-1 overflow-y-auto px-4 py-4",
          isBlindMode && "px-3 py-5"
        )}
      >
        {messages.length === 0 ? (
          <div
            role="status"
            className="flex h-full flex-col items-center justify-center text-center"
          >
            <p className="text-xl text-muted-foreground">No messages yet</p>
            <p className="mt-2 text-muted-foreground">
              {isBlindMode
                ? "Tap the microphone button below to send a voice message"
                : "Send a message to start the conversation"}
            </p>
          </div>
        ) : (
          <div className={cn("flex flex-col gap-3", isBlindMode && "gap-4")}>
            {messages.map((message) => (
              <ChatBubble
                key={message.id}
                message={message}
                onReplay={handleReplay}
                isBlindMode={isBlindMode}
              />
            ))}
            <div ref={messagesEndRef} aria-hidden="true" />
          </div>
        )}
      </main>

      {/* Input area */}
      <div id="chat-input-section">
        <ChatInput
          onSendMessage={onSendMessage}
          onVoiceStart={() => {
            // Announce to screen readers
            const announcement = document.createElement("div")
            announcement.setAttribute("role", "status")
            announcement.setAttribute("aria-live", "assertive")
            announcement.className = "sr-only"
            announcement.textContent = "Recording started"
            document.body.appendChild(announcement)
            setTimeout(() => document.body.removeChild(announcement), 1000)
          }}
          onVoiceEnd={(transcript) => {
            if (transcript) {
              onSendMessage(transcript)
            }
          }}
          isBlindMode={isBlindMode}
        />
      </div>
    </div>
  )
}
