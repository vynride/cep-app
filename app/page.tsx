"use client"

import { useAuth } from "@/lib/auth-context"
import { AuthPage } from "@/components/auth/auth-page"
import { ChatProvider, useChat } from "@/lib/chat-context"
import { ChatList } from "@/components/chat/chat-list"
import { ChatMessages } from "@/components/chat/chat-messages"
import { ChatInput } from "@/components/chat/chat-input"
import { ChatHeader } from "@/components/chat/chat-header"
import { MicButton } from "@/components/chat/mic-button"
import { VoiceFeedback } from "@/components/chat/voice-feedback"
import { ModeToggle } from "@/components/chat/mode-toggle"
import { AddContactDialog } from "@/components/chat/add-contact-dialog"
import { VoiceCommandInput } from "@/components/chat/voice-command-input"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

function ChatApp() {
  const { activeContactId, isBlindMode } = useChat()

  return (
    <div className="flex h-screen w-screen flex-col bg-background">
      {/* App Header */}
      <header className="flex items-center justify-between border-b border-border bg-card px-3 py-2 sm:px-4 sm:py-3 md:px-6">
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={cn(
              "flex size-10 items-center justify-center rounded-xl bg-primary",
              isBlindMode && "size-12"
            )}
            aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn(
                "size-6 text-primary-foreground",
                isBlindMode && "size-7"
              )}
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </svg>
          </div>
          <h1
            className={cn(
              "font-bold text-foreground",
              isBlindMode ? "text-2xl" : "text-lg sm:text-xl"
            )}
          >
            VoiceBridge Chat
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <ModeToggle />
          <LogoutButton />
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Chat List */}
        <aside
          className={cn(
            "flex flex-col border-r border-border bg-card",
            activeContactId ? "hidden md:flex" : "flex",
            "w-full md:w-80 lg:w-96"
          )}
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-2 sm:px-4 sm:py-3">
            <h2
              className={cn(
                "font-semibold text-foreground",
                isBlindMode ? "text-xl" : "text-base sm:text-lg"
              )}
            >
              Chats
            </h2>
            <AddContactDialog />
          </div>
          <div className="flex-1 overflow-hidden">
            <ChatList />
          </div>
        </aside>

        {/* Chat Area */}
        <main
          className={cn(
            "flex flex-1 flex-col",
            !activeContactId && "hidden md:flex"
          )}
        >
          <ChatHeader />
          <ChatMessages />
          <ChatInput />
        </main>
      </div>

      {/* Floating Components */}
      <VoiceFeedback />
      <VoiceCommandInput />
      <MicButton />

      {/* Screen Reader Instructions */}
      <div className="sr-only" role="status" aria-live="polite">
        <h2>Voice Commands Available</h2>
        <ul>
          <li>Say &quot;Open chat&quot; followed by a contact name to open a conversation</li>
          <li>Say &quot;Send message&quot; followed by your message to send it</li>
          <li>Say &quot;Save contact&quot; followed by a name to add a new contact</li>
        </ul>
      </div>
    </div>
  )
}

function LogoutButton() {
  const { logout } = useAuth()
  
  return (
    <button
      onClick={logout}
      className="px-3 py-2 text-sm font-medium rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
    >
      Logout
    </button>
  )
}

export default function Page() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="size-8" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthPage />
  }

  return (
    <ChatProvider>
      <ChatApp />
    </ChatProvider>
  )
}
