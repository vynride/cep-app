"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { User } from "lucide-react"

export interface Conversation {
  id: string
  contactName: string
  lastMessage: string
  timestamp: Date | string
  unreadCount?: number
  avatarUrl?: string
}

interface ChatListItemProps {
  conversation: Conversation
  onClick: (id: string) => void
  isBlindMode?: boolean
}

export function ChatListItem({
  conversation,
  onClick,
  isBlindMode = false,
}: ChatListItemProps) {
  const [formattedTime, setFormattedTime] = useState("")

  useEffect(() => {
    const formatTime = (date: Date | string) => {
      const dateObj = typeof date === 'string' ? new Date(date) : date
      const now = new Date()
      const isToday = dateObj.toDateString() === now.toDateString()
      
      if (isToday) {
        return dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
      
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      if (dateObj.toDateString() === yesterday.toDateString()) {
        return "Yesterday"
      }
      
      return dateObj.toLocaleDateString([], { month: "short", day: "numeric" })
    }

    setFormattedTime(formatTime(conversation.timestamp))
  }, [conversation.timestamp])

  return (
    <button
      type="button"
      onClick={() => onClick(conversation.id)}
      aria-label={`Open chat with ${conversation.contactName}. Last message: ${conversation.lastMessage}. ${
        conversation.unreadCount
          ? `${conversation.unreadCount} unread messages.`
          : ""
      } Time: ${formattedTime}`}
      className={cn(
        "flex w-full items-center gap-4 rounded-xl p-4 text-left transition-all",
        "min-h-18",
        "bg-card hover:bg-secondary focus:bg-secondary",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isBlindMode && "min-h-22 p-5"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-muted",
          "min-h-14 min-w-14",
          isBlindMode && "h-16 w-16 min-h-16 min-w-16"
        )}
        aria-hidden="true"
      >
        {conversation.avatarUrl ? (
          <img
            src={conversation.avatarUrl}
            alt=""
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <User className={cn("h-7 w-7 text-muted-foreground", isBlindMode && "h-8 w-8")} />
        )}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3
            className={cn(
              "truncate font-semibold text-foreground",
              isBlindMode ? "text-xl" : "text-lg"
            )}
          >
            {conversation.contactName}
          </h3>
          <time
            dateTime={(typeof conversation.timestamp === 'string' ? conversation.timestamp : conversation.timestamp.toISOString())}
            className={cn(
              "shrink-0 text-muted-foreground",
              isBlindMode ? "text-base" : "text-sm"
            )}
          >
            {formattedTime}
          </time>
        </div>
        <p
          className={cn(
            "truncate text-muted-foreground",
            isBlindMode ? "text-lg" : "text-base"
          )}
        >
          {conversation.lastMessage}
        </p>
      </div>

      {/* Unread badge */}
      {conversation.unreadCount && conversation.unreadCount > 0 && (
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold",
            "min-h-7 min-w-7 px-2",
            isBlindMode && "min-h-8 min-w-8 text-lg"
          )}
          aria-label={`${conversation.unreadCount} unread messages`}
        >
          {conversation.unreadCount}
        </div>
      )}
    </button>
  )
}
