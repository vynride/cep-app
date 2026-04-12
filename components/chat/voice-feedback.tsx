"use client"

import { useEffect } from "react"
import { Mic, Volume2 } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { cn } from "@/lib/utils"

export function VoiceFeedback() {
  const { isListening, voiceFeedback, recognizedText, isBlindMode, setVoiceFeedback } =
    useChat()

  // Clear feedback after 5 seconds
  useEffect(() => {
    if (voiceFeedback && !isListening) {
      const timer = setTimeout(() => {
        setVoiceFeedback("")
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [voiceFeedback, isListening, setVoiceFeedback])

  // Speak feedback automatically (both blind mode and sighted users)
  useEffect(() => {
    if (voiceFeedback && "speechSynthesis" in window) {
      // Cancel any pending utterances
      speechSynthesis.cancel()
      
      // Create and speak new utterance
      const utterance = new SpeechSynthesisUtterance(voiceFeedback)
      utterance.rate = 0.95
      utterance.pitch = 1
      utterance.volume = 1
      speechSynthesis.speak(utterance)
    }
  }, [voiceFeedback])

  if (!isListening && !voiceFeedback && !recognizedText) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        "fixed bottom-24 sm:bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-2xl bg-card p-3 sm:p-4 shadow-xl border border-border",
        isBlindMode ? "w-[90vw] sm:min-w-80 p-6" : "w-[90vw] sm:min-w-64"
      )}
    >
      <div className="flex flex-col gap-2 sm:gap-3">
        {isListening && (
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex size-8 sm:size-10 items-center justify-center rounded-full bg-mic-active/20 flex-shrink-0">
              <Mic className="size-4 sm:size-5 animate-pulse text-mic-active" />
            </div>
            <span
              className={cn(
                "font-medium text-foreground",
                isBlindMode ? "text-lg sm:text-xl" : "text-sm sm:text-base"
              )}
            >
              Listening...
            </span>
          </div>
        )}

        {recognizedText && (
          <div className="flex flex-col gap-1">
            <span
              className={cn("text-muted-foreground", isBlindMode ? "text-base" : "text-xs sm:text-sm")}
            >
              You said:
            </span>
            <p
              className={cn(
                "font-medium text-foreground break-words",
                isBlindMode ? "text-lg sm:text-xl" : "text-sm sm:text-base"
              )}
            >
              &quot;{recognizedText}&quot;
            </p>
          </div>
        )}

        {voiceFeedback && !isListening && (
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex size-8 sm:size-10 items-center justify-center rounded-full bg-primary/20 flex-shrink-0">
              <Volume2 className="size-4 sm:size-5 text-primary" />
            </div>
            <span
              className={cn(
                "font-medium text-foreground break-words",
                isBlindMode ? "text-lg sm:text-xl" : "text-sm sm:text-base"
              )}
            >
              {voiceFeedback}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
