"use client"

import { Eye, EyeOff } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export function ModeToggle() {
  const { isBlindMode, setIsBlindMode } = useChat()

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor="blind-mode-toggle"
        className={cn(
          "flex cursor-pointer items-center gap-2 text-foreground",
          isBlindMode ? "text-lg font-medium" : "text-sm"
        )}
      >
        {isBlindMode ? (
          <EyeOff className="size-5" aria-hidden="true" />
        ) : (
          <Eye className="size-5" aria-hidden="true" />
        )}
        <span>{isBlindMode ? "Blind Mode" : "Normal Mode"}</span>
      </label>
      <Switch
        id="blind-mode-toggle"
        checked={isBlindMode}
        onCheckedChange={setIsBlindMode}
        aria-label={`Switch to ${isBlindMode ? "normal" : "blind"} mode`}
      />
    </div>
  )
}
