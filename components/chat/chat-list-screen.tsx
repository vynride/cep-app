"use client"

import { cn } from "@/lib/utils"
import { ChatHeader } from "./chat-header"
import { ChatListItem, type Conversation } from "./chat-list-item"
import { MicrophoneButton } from "./microphone-button"
import { useState } from "react"

interface ChatListScreenProps {
  conversations: Conversation[]
  onSelectConversation: (id: string) => void
  onSettings: () => void
  onAddContact?: () => void
  isBlindMode?: boolean
}

export function ChatListScreen({
  conversations,
  onSelectConversation,
  onSettings,
  onAddContact,
  isBlindMode = false,
}: ChatListScreenProps) {
  const [isListening, setIsListening] = useState(false)
  const [isRecording, setIsRecording] = useState(false)

  const handleVoiceNav = () => {
    if (isRecording) {
      setIsRecording(false)
      setIsListening(true)
      // Simulate voice command processing
      setTimeout(() => {
        setIsListening(false)
      }, 1500)
    } else {
      setIsRecording(true)
    }
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <ChatHeader
        title="VoiceBridge"
        subtitle={`${conversations.length} conversations`}
        onSettings={onSettings}
        onAddContact={onAddContact}
        isBlindMode={isBlindMode}
      />

      {/* Skip to main content link for keyboard users */}
      <a
        href="#conversation-list"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to conversation list
      </a>

      {/* Voice navigation status */}
      {isListening && (
        <div
          role="status"
          aria-live="polite"
          className="bg-accent/20 px-4 py-3 text-center text-lg font-medium text-accent"
        >
          Say a contact name to open chat...
        </div>
      )}

      {/* Conversation list */}
      <main
        id="conversation-list"
        role="list"
        aria-label="Conversations"
        className={cn(
          "flex-1 overflow-y-auto px-3 py-4",
          isBlindMode && "px-4 py-5"
        )}
      >
        {conversations.length === 0 ? (
          <div
            role="status"
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <p className="text-xl text-muted-foreground">No conversations yet</p>
            <p className="mt-2 text-muted-foreground">
              Start a new chat to begin messaging
            </p>
          </div>
        ) : (
          <div className={cn("flex flex-col gap-2", isBlindMode && "gap-3")}>
            {conversations.map((conversation) => (
              <div key={conversation.id} role="listitem">
                <ChatListItem
                  conversation={conversation}
                  onClick={onSelectConversation}
                  isBlindMode={isBlindMode}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Floating microphone button for voice navigation */}
      <div
        className={cn(
          "fixed bottom-6 right-6 z-20",
          isBlindMode && "bottom-8 right-8"
        )}
      >
        <MicrophoneButton
          isRecording={isRecording}
          isListening={isListening}
          onToggle={handleVoiceNav}
          size="floating"
        />
        {!isRecording && !isListening && (
          <p
            className="mt-2 text-center text-xs text-muted-foreground"
            aria-hidden="true"
          >
            Voice nav
          </p>
        )}
      </div>
    </div>
  )
}
