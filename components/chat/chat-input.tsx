"use client"

import { cn } from "@/lib/utils"
import { useState } from "react"
import { MicrophoneButton } from "./microphone-button"
import { Send } from "lucide-react"

interface ChatInputProps {
  onSendMessage: (content: string) => void
  onVoiceStart?: () => void
  onVoiceEnd?: (transcript: string) => void
  isBlindMode?: boolean
  className?: string
}

export function ChatInput({
  onSendMessage,
  onVoiceStart,
  onVoiceEnd,
  isBlindMode = false,
  className,
}: ChatInputProps) {
  const [message, setMessage] = useState("")
  const [isRecording, setIsRecording] = useState(false)
  const [isListening, setIsListening] = useState(false)

  const handleSend = () => {
    if (message.trim()) {
      onSendMessage(message.trim())
      setMessage("")
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleVoiceToggle = () => {
    if (isRecording) {
      setIsRecording(false)
      setIsListening(true)
      // Simulate processing
      setTimeout(() => {
        setIsListening(false)
        onVoiceEnd?.("This is a sample voice message")
      }, 1500)
    } else {
      setIsRecording(true)
      onVoiceStart?.()
    }
  }

  const handleVoiceStop = () => {
    setIsRecording(false)
    setIsListening(true)
    setTimeout(() => {
      setIsListening(false)
      onVoiceEnd?.("Voice message recorded")
    }, 1000)
  }

  return (
    <div
      className={cn(
        "sticky bottom-0 border-t border-border bg-card p-4",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3",
          isBlindMode && "flex-col gap-4"
        )}
      >
        {/* Text input - optional, less prominent in blind mode */}
        {!isBlindMode && (
          <div className="relative flex-1">
            <label htmlFor="chat-input" className="sr-only">
              Type a message
            </label>
            <input
              id="chat-input"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              className={cn(
                "w-full rounded-full border border-border bg-input px-5 py-3",
                "text-lg text-foreground placeholder:text-muted-foreground",
                "min-h-[48px]",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              )}
              aria-label="Message input"
            />
          </div>
        )}

        {/* Voice input controls - primary in blind mode */}
        <div
          className={cn(
            "flex items-center gap-3",
            isBlindMode && "w-full justify-center gap-6"
          )}
        >
          <MicrophoneButton
            isRecording={isRecording}
            isListening={isListening}
            onToggle={handleVoiceToggle}
            onStop={handleVoiceStop}
            size={isBlindMode ? "large" : "default"}
          />

          {/* Send button */}
          {(!isBlindMode || message.trim()) && (
            <button
              type="button"
              onClick={handleSend}
              disabled={!message.trim()}
              aria-label="Send message"
              className={cn(
                "flex items-center justify-center rounded-full bg-primary text-primary-foreground transition-all",
                "h-12 w-12 min-h-[48px] min-w-[48px]",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "hover:bg-primary/90"
              )}
            >
              <Send className="h-6 w-6" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Voice status indicator */}
        {(isRecording || isListening) && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "text-center text-lg font-medium",
              isRecording ? "text-recording" : "text-accent"
            )}
          >
            {isRecording ? "Recording..." : "Processing..."}
          </div>
        )}
      </div>

      {/* Blind mode: additional context */}
      {isBlindMode && (
        <p className="mt-4 text-center text-muted-foreground">
          Tap the microphone button to record a voice message
        </p>
      )}
    </div>
  )
}
