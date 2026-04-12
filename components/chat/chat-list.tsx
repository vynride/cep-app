"use client"

import { useChat, type Contact } from "@/lib/chat-context"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"



function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

interface ChatListItemProps {
  contact: Contact
  isActive: boolean
  onClick: () => void
  isBlindMode: boolean
}

function ChatListItem({ contact, isActive, onClick, isBlindMode }: ChatListItemProps) {
  return (
    <button
      onClick={onClick}
      aria-label={`Open chat with ${contact.name}. ${contact.unreadCount ? `${contact.unreadCount} unread messages.` : ""} Last message: ${contact.lastMessage || "No messages"}`}
      className={cn(
        "flex w-full items-center gap-4 p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isActive ? "bg-primary/10" : "hover:bg-muted/50",
        isBlindMode && "min-h-20 p-5"
      )}
    >
      <Avatar className={cn("size-12 shrink-0", isBlindMode && "size-14")}>
        <AvatarFallback className="bg-primary text-primary-foreground text-lg font-semibold">
          {getInitials(contact.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <div className="flex w-full items-center justify-between gap-2">
          <span
            className={cn(
              "truncate font-semibold text-foreground",
              isBlindMode ? "text-xl" : "text-base"
            )}
          >
            {contact.name}
          </span>
          {contact.lastMessageTime && (
            <span
              className={cn(
                "shrink-0 text-muted-foreground",
                isBlindMode ? "text-base" : "text-xs"
              )}
            >
              {contact.lastMessageTime}
            </span>
          )}
        </div>
        <div className="flex w-full items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-muted-foreground",
              isBlindMode ? "text-base" : "text-sm"
            )}
          >
            {contact.lastMessage || "No messages yet"}
          </span>
          {contact.unreadCount ? (
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {contact.unreadCount}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  )
}

export function ChatList() {
  const { contacts, activeContactId, setActiveContactId, isBlindMode } = useChat()
  console.log("Rendering ChatList with contacts:", contacts, "Active Contact ID:", activeContactId)
  if(contacts.length === 0) return null;
  return (
    <ScrollArea className="h-full">
      <nav aria-label="Chat contacts list" role="navigation">
        <ul className="divide-y divide-border">
          {contacts
            .filter(i => !String(i.id).startsWith("contact:"))
            .map((contact) => (
              <li key={contact.id}>
                <ChatListItem
                  contact={contact}
                  isActive={activeContactId === contact.id}
                  onClick={() => setActiveContactId(contact.id)}
                  isBlindMode={isBlindMode}
                />
              </li>
            ))}
        </ul>
      </nav>
    </ScrollArea>
  )
}
