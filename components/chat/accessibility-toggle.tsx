"use client"

import { cn } from "@/lib/utils"
import { Eye, EyeOff } from "lucide-react"

interface AccessibilityToggleProps {
  isBlindMode: boolean
  onToggle: () => void
  className?: string
}

export function AccessibilityToggle({
  isBlindMode,
  onToggle,
  className,
}: AccessibilityToggleProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-xl bg-card p-4",
        className
      )}
    >
      <div className="flex-1">
        <p className="text-lg font-semibold text-foreground">
          Accessibility Mode
        </p>
        <p className="text-sm text-muted-foreground">
          {isBlindMode ? "Blind Mode: Voice controls emphasized" : "Normal Mode: Full UI visible"}
        </p>
      </div>
      
      <button
        type="button"
        role="switch"
        aria-checked={isBlindMode}
        aria-label={`Switch to ${isBlindMode ? "normal" : "blind"} mode`}
        onClick={onToggle}
        className={cn(
          "relative flex items-center rounded-full p-1 transition-all",
          "h-14 w-28 min-h-[56px] min-w-[112px]",
          "focus:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          isBlindMode ? "bg-primary" : "bg-muted"
        )}
      >
        {/* Toggle thumb */}
        <span
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full bg-card transition-transform shadow-md",
            isBlindMode ? "translate-x-14" : "translate-x-0"
          )}
          aria-hidden="true"
        >
          {isBlindMode ? (
            <EyeOff className="h-6 w-6 text-primary" />
          ) : (
            <Eye className="h-6 w-6 text-foreground" />
          )}
        </span>
        
        {/* Labels */}
        <span className="sr-only">
          {isBlindMode ? "Blind mode enabled" : "Normal mode enabled"}
        </span>
      </button>
    </div>
  )
}
