"use client"

import { useState, type FormEvent, type KeyboardEvent } from "react"
import { Send } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ChatInput() {
  const { activeContactId, sendMessage, isBlindMode, getActiveContact } = useChat()
  const [message, setMessage] = useState("")

  const activeContact = getActiveContact()

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (message.trim() && activeContactId) {
      sendMessage(message)
      setMessage("")
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (message.trim() && activeContactId) {
        sendMessage(message)
        setMessage("")
      }
    }
  }

  if (!activeContactId) {
    return null
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-3 border-t border-border bg-card p-4"
      aria-label={`Send message to ${activeContact?.name}`}
    >
      <div className="flex-1">
        <label htmlFor="message-input" className="sr-only">
          Type a message
        </label>
        <textarea
          id="message-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className={cn(
            "w-full resize-none rounded-xl border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring",
            isBlindMode ? "min-h-16 text-lg" : "min-h-12 text-base"
          )}
          aria-describedby="message-hint"
        />
        <span id="message-hint" className="sr-only">
          Press Enter to send, Shift+Enter for new line
        </span>
      </div>
      <Button
        type="submit"
        size={isBlindMode ? "icon-lg" : "icon"}
        disabled={!message.trim()}
        aria-label="Send message"
        className={cn(
          "shrink-0 rounded-full",
          isBlindMode && "size-14"
        )}
      >
        <Send className={cn("size-5", isBlindMode && "size-6")} />
      </Button>
    </form>
  )
}
