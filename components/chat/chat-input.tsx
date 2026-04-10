"use client"

import { cn } from "@/lib/utils"
import { useState, useEffect, useRef, useCallback } from "react"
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
  const recognitionRef = useRef<any>(null)

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = false
        recognitionRef.current.interimResults = false
        recognitionRef.current.lang = 'en-US'

        recognitionRef.current.onstart = () => {
          setIsRecording(true)
          onVoiceStart?.()
        }

        recognitionRef.current.onresult = (event: any) => {
          let transcript = ''
          for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript
          }
          if (transcript) {
            setMessage(prev => prev + (prev ? ' ' : '') + transcript)
            onVoiceEnd?.(transcript)
          }
        }

        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error)
          setIsRecording(false)
          setIsListening(false)
        }

        recognitionRef.current.onend = () => {
          setIsRecording(false)
          setIsListening(false)
        }
      }
    }

    return () => {
      if (recognitionRef.current && isRecording) {
        recognitionRef.current.abort()
      }
    }
  }, [onVoiceStart, onVoiceEnd, isRecording])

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

  const handleVoiceToggle = useCallback(() => {
    if (!recognitionRef.current) {
      console.warn('Speech Recognition not supported')
      return
    }

    if (isRecording) {
      recognitionRef.current.stop()
      setIsListening(true)
      setIsRecording(false)
    } else {
      try {
        recognitionRef.current.start()
      } catch (error) {
        console.error('Error starting speech recognition:', error)
      }
    }
  }, [isRecording])

  const handleVoiceStop = useCallback(() => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop()
    }
  }, [isRecording])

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
