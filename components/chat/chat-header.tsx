"use client"

import { cn } from "@/lib/utils"
import { ArrowLeft, Settings, User, Phone, Video, UserPlus } from "lucide-react"

interface ChatHeaderProps {
  title: string
  subtitle?: string
  onBack?: () => void
  onSettings?: () => void
  onAddContact?: () => void
  showCallButtons?: boolean
  isBlindMode?: boolean
  className?: string
}

export function ChatHeader({
  title,
  subtitle,
  onBack,
  onSettings,
  onAddContact,
  showCallButtons = false,
  isBlindMode = false,
  className,
}: ChatHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-card px-4 py-3",
        isBlindMode && "py-4",
        className
      )}
      role="banner"
    >
      {/* Back button */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className={cn(
            "flex items-center justify-center rounded-full transition-all",
            "h-12 w-12 min-h-[48px] min-w-[48px]",
            "hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )}
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>
      )}

      {/* Avatar for chat screen */}
      {showCallButtons && (
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted",
            "min-h-[48px] min-w-[48px]"
          )}
          aria-hidden="true"
        >
          <User className="h-6 w-6 text-muted-foreground" />
        </div>
      )}

      {/* Title and subtitle */}
      <div className="min-w-0 flex-1">
        <h1
          className={cn(
            "truncate font-bold text-foreground",
            isBlindMode ? "text-2xl" : "text-xl"
          )}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1">
        {showCallButtons && !isBlindMode && (
          <>
            <button
              type="button"
              aria-label="Voice call"
              className={cn(
                "flex items-center justify-center rounded-full transition-all",
                "h-12 w-12 min-h-[48px] min-w-[48px]",
                "hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Video call"
              className={cn(
                "flex items-center justify-center rounded-full transition-all",
                "h-12 w-12 min-h-[48px] min-w-[48px]",
                "hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <Video className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
        
        {onAddContact && (
          <button
            type="button"
            onClick={onAddContact}
            aria-label="Add contact"
            className={cn(
              "flex items-center justify-center rounded-full transition-all",
              "h-12 w-12 min-h-[48px] min-w-[48px]",
              "hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <UserPlus className="h-6 w-6" aria-hidden="true" />
          </button>
        )}
        
        {onSettings && (
          <button
            type="button"
            onClick={onSettings}
            aria-label="Settings"
            className={cn(
              "flex items-center justify-center rounded-full transition-all",
              "h-12 w-12 min-h-[48px] min-w-[48px]",
              "hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <Settings className="h-6 w-6" aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  )
}
