"use client"

import { useEffect, useRef } from "react"
import { Volume2 } from "lucide-react"
import { useChat, type Message } from "@/lib/chat-context"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"



interface MessageBubbleProps {
  message: Message
  isBlindMode: boolean
}

function MessageBubble({ message, isBlindMode }: MessageBubbleProps) {
  const isSent = message.sender === "user"

  const handlePlayAudio = () => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(message.content)
      utterance.rate = 0.9
      speechSynthesis.speak(utterance)
    }
  }

  return (
    <div
      className={cn(
        "flex w-full items-end gap-2",
        isSent ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "group relative flex max-w-[80%] flex-col gap-1 rounded-2xl px-4 py-2.5",
          isSent
            ? "rounded-br-md bg-sent-bubble text-sent-bubble-foreground"
            : "rounded-bl-md bg-received-bubble text-received-bubble-foreground",
          isBlindMode && "px-5 py-3.5"
        )}
      >
        <p className={cn("leading-relaxed", isBlindMode ? "text-lg" : "text-base")}>
          {message.content}
        </p>
        <div className="flex items-center justify-between gap-3">
          <span
            className={cn(
              "opacity-70",
              isBlindMode ? "text-sm" : "text-xs"
            )}
          >
            {message.timestamp}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handlePlayAudio}
            aria-label={`Play audio for message: ${message.content}`}
            className={cn(
              "size-6 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100",
              isSent
                ? "text-sent-bubble-foreground hover:bg-sent-bubble-foreground/20"
                : "text-received-bubble-foreground hover:bg-received-bubble-foreground/20",
              isBlindMode && "size-8 opacity-100"
            )}
          >
            <Volume2 className={cn("size-4", isBlindMode && "size-5")} />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ChatMessages() {
  const { activeContactId, getContactMessages, isBlindMode } = useChat()
  const scrollRef = useRef<HTMLDivElement>(null)

  const messages = activeContactId ? getContactMessages(activeContactId) : []

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages])

  if (!activeContactId) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div className={cn("text-muted-foreground", isBlindMode ? "text-2xl" : "text-lg")}>
          Select a conversation to start chatting
        </div>
        <p className={cn("max-w-sm text-muted-foreground", isBlindMode ? "text-lg" : "text-sm")}>
          Or use voice command: &quot;Open chat [name]&quot;
        </p>
      </div>
    )
  }

  return (
    <ScrollArea className="flex-1 p-4">
      <div className="flex flex-col gap-3" role="log" aria-label="Chat messages">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} isBlindMode={isBlindMode} />
        ))}
        <div ref={scrollRef} />
      </div>
    </ScrollArea>
  )
}
