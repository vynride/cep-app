"use client"

import { useState, type FormEvent, type KeyboardEvent } from "react"
import { Keyboard, Send } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function VoiceCommandInput() {
  const {
    isBlindMode,
    contacts,
    setActiveContactId,
    sendMessage,
    addContact,
    activeContactId,
    setVoiceFeedback,
    voiceFeedback,
  } = useChat()
  const [command, setCommand] = useState("")
  const [isVisible, setIsVisible] = useState(false)
  const [showCommands, setShowCommands] = useState(false)

  // Show command input only after user explicitly opens it
  const showCommandInput = isVisible

  const processCommand = (text: string) => {
    const lowerText = text.toLowerCase().trim()

    // Save contact command
    if (lowerText.startsWith("save contact ") || lowerText.startsWith("add contact ")) {
      const name = text.replace(/^(save contact |add contact )/i, "").trim()
      if (name) {
        addContact(name)
        setVoiceFeedback(`Contact "${name}" saved!`)
        return true
      }
    }

    // Open chat command
    if (lowerText.startsWith("open chat ") || lowerText.startsWith("open ")) {
      const searchName = text.replace(/^(open chat |open )/i, "").trim().toLowerCase()
      const contact = contacts.find((c) =>
        c.name.toLowerCase().includes(searchName)
      )
      if (contact) {
        setActiveContactId(contact.id)
        setVoiceFeedback(`Opening chat with ${contact.name}`)
        return true
      } else {
        setVoiceFeedback(`Contact "${searchName}" not found. Try: save contact ${searchName}`)
        return false
      }
    }

    // Send message command
    if (lowerText.startsWith("send message ") || lowerText.startsWith("send ")) {
      const message = text.replace(/^(send message |send )/i, "").trim()
      if (message && activeContactId) {
        sendMessage(message)
        setVoiceFeedback("Message sent!")
        return true
      } else if (!activeContactId) {
        setVoiceFeedback("Please open a chat first. Try: open chat [name]")
        return false
      }
    }

    // If no command matched, show help
    setVoiceFeedback("Commands: 'open chat [name]', 'save contact [name]', 'send [message]'")
    return false
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (command.trim()) {
      processCommand(command)
      setCommand("")
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      if (command.trim()) {
        processCommand(command)
        setCommand("")
      }
    }
  }

  if (!showCommandInput) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsVisible(true)}
        className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 gap-2 rounded-full shadow-lg"
        aria-label="Open voice command input"
      >
        <Keyboard className="size-4" />
        <span className="hidden sm:inline">Type Commands</span>
      </Button>
    )
  }

  return (
    <div
      className={cn(
        "fixed bottom-6 left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-border bg-card p-3 shadow-xl",
        isBlindMode && "p-4"
      )}
    >
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="e.g., open chat Mom, send Hello!"
          className={cn(
            "flex-1 rounded-xl border border-input bg-background px-4 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring",
            isBlindMode ? "text-lg py-3" : "text-sm"
          )}
          aria-label="Type a voice command"
          autoFocus
        />
        <Button
          type="submit"
          size="icon"
          disabled={!command.trim()}
          aria-label="Execute command"
          className="rounded-full"
        >
          <Send className="size-4" />
        </Button>
      </form>

      <div className="mt-2 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowCommands((prev) => !prev)}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          {showCommands ? "Hide Commands" : "Show Commands"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setIsVisible(false)
            setShowCommands(false)
            setVoiceFeedback("")
          }}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          Close
        </Button>
      </div>

      {showCommands && (
        <div
          className={cn(
            "mt-2 text-muted-foreground",
            isBlindMode ? "text-base" : "text-xs"
          )}
        >
          <p className="mb-1 font-medium text-foreground">Available Commands:</p>
          <ul className="space-y-0.5">
            <li>&bull; <span className="font-mono text-primary">open chat Mom</span> - Opens a chat</li>
            <li>&bull; <span className="font-mono text-primary">save contact Dad</span> - Adds a contact</li>
            <li>&bull; <span className="font-mono text-primary">send Hello!</span> - Sends a message</li>
          </ul>
        </div>
      )}
    </div>
  )
}
