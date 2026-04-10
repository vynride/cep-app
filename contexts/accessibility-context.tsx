"use client"

import { createContext, useContext, useState, useCallback, type ReactNode } from "react"

type AccessibilityMode = "normal" | "blind"

interface AccessibilityContextType {
  mode: AccessibilityMode
  setMode: (mode: AccessibilityMode) => void
  toggleMode: () => void
  isBlindMode: boolean
  announceMessage: (message: string) => void
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined)

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<AccessibilityMode>("normal")

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === "normal" ? "blind" : "normal"))
  }, [])

  const isBlindMode = mode === "blind"

  const announceMessage = useCallback((message: string) => {
    // Create a live region announcement for screen readers
    const announcement = document.createElement("div")
    announcement.setAttribute("role", "status")
    announcement.setAttribute("aria-live", "polite")
    announcement.setAttribute("aria-atomic", "true")
    announcement.className = "sr-only"
    announcement.textContent = message
    document.body.appendChild(announcement)

    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement)
    }, 1000)
  }, [])

  return (
    <AccessibilityContext.Provider
      value={{
        mode,
        setMode,
        toggleMode,
        isBlindMode,
        announceMessage,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  )
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext)
  if (context === undefined) {
    throw new Error("useAccessibility must be used within an AccessibilityProvider")
  }
  return context
}
