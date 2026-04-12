"use client"

import { useCallback, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Mic, MicOff } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type VoiceResponse = {
  status: string
  action: string
  data?: {
    message?: string
    state?: string
    pendingName?: string
    conversationId?: string
    contactId?: string
  }
}

function speakFeedback(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return
  }

  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 1
  utterance.volume = 1
  speechSynthesis.speak(utterance)
}

export function MicButton() {
  const router = useRouter()
  const { user } = useAuth()
  const {
    isListening,
    setIsListening,
    setVoiceFeedback,
    setRecognizedText,
    isBlindMode,
    activeConversationId,
    setActiveConversationId,
  } = useChat()

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const userIdRef = useRef<string>("")

  // Get userId from auth context
  useEffect(() => {
    if (user?.id) {
      userIdRef.current = user.id
    }
  }, [user?.id])

  const handleVoiceResponse = useCallback(
    (response: VoiceResponse) => {
      const { action, data, status } = response

      // Handle error responses
      if (status === "error") {
        const errorMessage = data?.message ?? `Error: ${action}`
        setVoiceFeedback(errorMessage)
        speakFeedback(errorMessage)
        return
      }

      // Handle open_chat response
      if (action === "open_chat" && data?.conversationId) {
        const message =
          data.message ?? `Opening conversation`
        setVoiceFeedback(message)
        speakFeedback(message)
        setActiveConversationId(data.conversationId)
        router.push(
          `/conversations/${data.conversationId}?userId=${encodeURIComponent(userIdRef.current)}`
        )
        return
      }

      // Handle save_contact response
      if (action === "save_contact") {
        if (data?.state === "awaiting_number") {
          const message =
            data.message ?? `Awaiting phone number for ${data.pendingName}`
          setVoiceFeedback(message)
          speakFeedback(message)
          return
        }

        if (data?.state === "completed") {
          const message = data.message ?? `Contact saved successfully`
          setVoiceFeedback(message)
          speakFeedback(message)
          return
        }
      }

      // Handle send_message response
      if (action === "send_message") {
        const message = data?.message ?? "Message sent"
        setVoiceFeedback(message)
        speakFeedback(message)
        return
      }

      // Default feedback
      const message = data?.message ?? `${action} completed`
      setVoiceFeedback(message)
      speakFeedback(message)
    },
    [setVoiceFeedback, setActiveConversationId, router]
  )

  const processVoiceCommand = useCallback(
    async (transcript: string) => {
      if (!userIdRef.current) {
        const message = "User ID not found. Please reload the page."
        setVoiceFeedback(message)
        speakFeedback(message)
        return
      }

      try {
        const response = await fetch("/api/voice/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: userIdRef.current,
            commandText: transcript,
            activeConversationId: activeConversationId || undefined,
          }),
        })

        const json: VoiceResponse = await response.json()
        handleVoiceResponse(json)
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to process voice command"
        setVoiceFeedback(message)
        speakFeedback(message)
      }
    },
    [activeConversationId, setVoiceFeedback, handleVoiceResponse]
  )

  const startListening = useCallback(() => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      const message = "Voice recognition not supported in this browser"
      setVoiceFeedback(message)
      speakFeedback(message)
      return
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()

    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = "en-US"

    recognition.onstart = () => {
      setIsListening(true)
      setVoiceFeedback("Listening...")
      setRecognizedText("")
      speakFeedback("Listening")
    }

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join("")

      setRecognizedText(transcript)

      if (event.results[0].isFinal) {
        setVoiceFeedback("Processing...")
        void processVoiceCommand(transcript)
      }
    }

    recognition.onerror = (event) => {
      setIsListening(false)
      // Handle network errors
      if (event.error === "network") {
        const message =
          "Speech service unavailable. Please try again or use text input."
        setVoiceFeedback(message)
        speakFeedback(message)
        return
      }
      // Handle other common speech recognition errors
      const errorMessages: Record<string, string> = {
        "not-allowed": "Microphone access denied. Please allow microphone permissions.",
        "no-speech": "No speech detected. Please try again.",
        aborted: "Voice input cancelled.",
        "audio-capture": "No microphone found.",
        "service-not-allowed": "Speech service not available.",
      }
      const message = errorMessages[event.error] ?? `Voice error: ${event.error}`
      setVoiceFeedback(message)
      speakFeedback(message)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [setIsListening, setVoiceFeedback, setRecognizedText, processVoiceCommand])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }, [setIsListening])

  const toggleListening = () => {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  return (
    <div className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2">
      <div className="rounded-lg bg-card/95 px-2 py-1 text-xs text-muted-foreground shadow-md backdrop-blur-sm max-w-[180px] sm:max-w-[200px] text-center hidden sm:block">
        Use voice commands
      </div>
      <Button
        onClick={toggleListening}
        size="icon-lg"
        aria-label={isListening ? "Stop listening" : "Start voice command"}
        aria-pressed={isListening}
        className={cn(
          "rounded-full shadow-lg transition-all duration-300",
          isBlindMode ? "size-20" : "size-14 sm:size-16",
          isListening
            ? "animate-pulse bg-mic-active text-white hover:bg-mic-active/90"
            : "bg-mic-idle text-white hover:bg-mic-idle/90"
        )}
      >
        {isListening ? (
          <MicOff className={cn("size-6 sm:size-7", isBlindMode && "size-9")} />
        ) : (
          <Mic className={cn("size-6 sm:size-7", isBlindMode && "size-9")} />
        )}
      </Button>
    </div>
  )
}
