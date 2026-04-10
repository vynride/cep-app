"use client"

import { cn } from "@/lib/utils"
import { Mic, MicOff, Square } from "lucide-react"

interface MicrophoneButtonProps {
  isRecording: boolean
  isListening?: boolean
  onToggle: () => void
  onStop?: () => void
  size?: "default" | "large" | "floating"
  className?: string
  disabled?: boolean
}

export function MicrophoneButton({
  isRecording,
  isListening = false,
  onToggle,
  onStop,
  size = "default",
  className,
  disabled = false,
}: MicrophoneButtonProps) {
  const sizeClasses = {
    default: "h-12 w-12 min-h-[48px] min-w-[48px]",
    large: "h-16 w-16 min-h-[64px] min-w-[64px]",
    floating: "h-16 w-16 min-h-[64px] min-w-[64px] shadow-lg",
  }

  const iconSizeClasses = {
    default: "h-6 w-6",
    large: "h-8 w-8",
    floating: "h-8 w-8",
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={isRecording && onStop ? onStop : onToggle}
        disabled={disabled}
        aria-label={
          isRecording
            ? "Stop recording voice message"
            : isListening
            ? "Processing voice input"
            : "Start recording voice message"
        }
        aria-pressed={isRecording}
        className={cn(
          "relative flex items-center justify-center rounded-full transition-all duration-200",
          "focus:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          isRecording
            ? "bg-recording text-foreground animate-pulse"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
          sizeClasses[size],
          className
        )}
      >
        {isRecording ? (
          onStop ? (
            <Square className={cn(iconSizeClasses[size])} aria-hidden="true" />
          ) : (
            <MicOff className={cn(iconSizeClasses[size])} aria-hidden="true" />
          )
        ) : (
          <Mic className={cn(iconSizeClasses[size])} aria-hidden="true" />
        )}
        
        {/* Recording indicator ring */}
        {isRecording && (
          <span
            className="absolute inset-0 rounded-full border-4 border-recording animate-ping"
            aria-hidden="true"
          />
        )}
      </button>
      
      {/* Status text for screen readers and visual feedback */}
      {isListening && (
        <span
          role="status"
          aria-live="polite"
          className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap text-sm font-medium text-foreground"
        >
          Listening...
        </span>
      )}
    </div>
  )
}
