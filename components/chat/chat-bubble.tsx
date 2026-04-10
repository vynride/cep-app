"use client"

import { cn } from "@/lib/utils"
import { Play, Pause, Check, CheckCheck } from "lucide-react"
import { useState } from "react"

export interface Message {
  id: string
  content: string
  timestamp?: Date | string
  isSent: boolean
  isRead?: boolean
  senderName?: string
  isVoiceMessage?: boolean
}

interface ChatBubbleProps {
  message: Message
  onReplay?: (messageId: string) => void
  isPlaying?: boolean
  isBlindMode?: boolean
}

export function ChatBubble({
  message,
  onReplay,
  isPlaying = false,
  isBlindMode = false,
}: ChatBubbleProps) {
  const [localPlaying, setLocalPlaying] = useState(false)

  const handleReplay = () => {
    setLocalPlaying(!localPlaying)
    onReplay?.(message.id)
  }

  const formatTime = (date: Date | string | undefined) => {
    if (!date) return ''
    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return ''
    return dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  const playing = isPlaying || localPlaying

  return (
    <div
      className={cn(
        "flex w-full",
        message.isSent ? "justify-end" : "justify-start"
      )}
    >
      <div
        role="article"
        aria-label={`${message.isSent ? "Sent" : "Received"} message from ${
          message.senderName || (message.isSent ? "you" : "contact")
        } at ${formatTime(message.timestamp)}: ${message.content}`}
        className={cn(
          "relative max-w-[85%] rounded-2xl px-5 py-4 transition-all",
          "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          message.isSent
            ? "bg-sent-bubble text-sent-bubble-foreground rounded-br-sm"
            : "bg-received-bubble text-received-bubble-foreground rounded-bl-sm",
          isBlindMode && "max-w-full w-full"
        )}
      >
        {/* Sender name for received messages */}
        {!message.isSent && message.senderName && (
          <p className="mb-1 text-sm font-semibold text-accent">
            {message.senderName}
          </p>
        )}

        {/* Message content */}
        <p
          className={cn(
            "text-lg leading-relaxed",
            isBlindMode && "text-xl"
          )}
        >
          {message.content}
        </p>

        {/* Footer with time and actions */}
        <div
          className={cn(
            "mt-2 flex items-center gap-3",
            message.isSent ? "justify-end" : "justify-between"
          )}
        >
          {/* Replay button */}
          <button
            type="button"
            onClick={handleReplay}
            aria-label={playing ? "Pause message audio" : "Replay message as audio"}
            className={cn(
              "flex items-center justify-center rounded-full p-2 transition-all",
              "min-h-[44px] min-w-[44px]",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              message.isSent
                ? "bg-sent-bubble-foreground/20 hover:bg-sent-bubble-foreground/30 text-sent-bubble-foreground"
                : "bg-received-bubble-foreground/20 hover:bg-received-bubble-foreground/30 text-received-bubble-foreground"
            )}
          >
            {playing ? (
              <Pause className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="sr-only">
              {playing ? "Pause" : "Play"} message
            </span>
          </button>

          {/* Timestamp and read status */}
          <div className="flex items-center gap-1.5 text-sm opacity-80">
            <time dateTime={message.timestamp.toISOString()}>
              {formatTime(message.timestamp)}
            </time>
            {message.isSent && (
              <span aria-label={message.isRead ? "Read" : "Delivered"}>
                {message.isRead ? (
                  <CheckCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                ) : (
                  <Check className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
