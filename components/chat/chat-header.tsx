"use client"

import { ArrowLeft, Phone, Video } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export function ChatHeader() {
  const { activeContactId, getActiveContact, setActiveContactId, isBlindMode } =
    useChat()

  const activeContact = getActiveContact()

  if (!activeContactId || !activeContact) {
    return (
      <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
        <h1
          className={cn(
            "font-semibold text-foreground",
            isBlindMode ? "text-2xl" : "text-xl"
          )}
        >
          VoiceBridge Chat
        </h1>
      </header>
    )
  }

  return (
    <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setActiveContactId(null)}
        className="shrink-0 md:hidden"
        aria-label="Back to chat list"
      >
        <ArrowLeft className="size-5" />
      </Button>
      <Avatar className={cn("size-10 shrink-0", isBlindMode && "size-12")}>
        <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
          {getInitials(activeContact.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2
          className={cn(
            "truncate font-semibold text-foreground",
            isBlindMode ? "text-xl" : "text-base"
          )}
        >
          {activeContact.name}
        </h2>
        <span
          className={cn(
            "text-muted-foreground",
            isBlindMode ? "text-base" : "text-xs"
          )}
        >
          Online
        </span>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Voice call ${activeContact.name}`}
        >
          <Phone className="size-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Video call ${activeContact.name}`}
        >
          <Video className="size-5" />
        </Button>
      </div>
    </header>
  )
}
