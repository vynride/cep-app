"use client"

import { cn } from "@/lib/utils"
import { ChatHeader } from "./chat-header"
import { AccessibilityToggle } from "./accessibility-toggle"
import { Volume2, Bell, Moon, HelpCircle, Info, Users } from "lucide-react"
import { useRouter } from "next/navigation"

interface SettingsScreenProps {
  onBack: () => void
  isBlindMode: boolean
  onToggleMode: () => void
}

export function SettingsScreen({
  onBack,
  isBlindMode,
  onToggleMode,
}: SettingsScreenProps) {
  const router = useRouter()

  const settingsItems: Array<{
    icon: any
    label: string
    description: string
    onClick?: () => void
  }> = [
    {
      icon: Users,
      label: "Contacts",
      description: "View and manage your contacts",
      onClick: () => router.push("/contacts"),
    },
    {
      icon: Volume2,
      label: "Audio Settings",
      description: "Adjust voice volume and speed",
    },
    {
      icon: Bell,
      label: "Notifications",
      description: "Manage notification preferences",
    },
    {
      icon: Moon,
      label: "Appearance",
      description: "Theme and display options",
    },
    {
      icon: HelpCircle,
      label: "Help & Support",
      description: "Get help with VoiceBridge",
    },
    {
      icon: Info,
      label: "About",
      description: "App version and information",
    },
  ]

  return (
    <div className="flex h-full flex-col bg-background">
      <ChatHeader
        title="Settings"
        onBack={onBack}
        isBlindMode={isBlindMode}
      />

      <main
        className={cn(
          "flex-1 overflow-y-auto px-4 py-6",
          isBlindMode && "px-5 py-8"
        )}
      >
        {/* Accessibility Mode Toggle - Featured prominently */}
        <section aria-labelledby="accessibility-heading" className="mb-8">
          <h2
            id="accessibility-heading"
            className={cn(
              "mb-4 font-bold text-foreground",
              isBlindMode ? "text-2xl" : "text-xl"
            )}
          >
            Accessibility
          </h2>
          <AccessibilityToggle
            isBlindMode={isBlindMode}
            onToggle={onToggleMode}
          />
          
          {/* Mode description */}
          <div
            className={cn(
              "mt-4 rounded-xl bg-muted p-4",
              isBlindMode && "p-5"
            )}
          >
            <h3
              className={cn(
                "font-semibold text-foreground",
                isBlindMode ? "text-xl" : "text-lg"
              )}
            >
              {isBlindMode ? "Blind Mode Features" : "Normal Mode Features"}
            </h3>
            <ul
              className={cn(
                "mt-2 space-y-2 text-muted-foreground",
                isBlindMode ? "text-lg" : "text-base"
              )}
            >
              {isBlindMode ? (
                <>
                  <li>• Larger touch targets and text</li>
                  <li>• Voice-first message input</li>
                  <li>• Simplified, minimal interface</li>
                  <li>• Enhanced screen reader support</li>
                  <li>• Audio replay for all messages</li>
                </>
              ) : (
                <>
                  <li>• Full visual interface</li>
                  <li>• Text and voice messaging</li>
                  <li>• Call buttons visible</li>
                  <li>• Standard touch targets</li>
                  <li>• All UI elements displayed</li>
                </>
              )}
            </ul>
          </div>
        </section>

        {/* Other settings */}
        <section aria-labelledby="other-settings-heading">
          <h2
            id="other-settings-heading"
            className={cn(
              "mb-4 font-bold text-foreground",
              isBlindMode ? "text-2xl" : "text-xl"
            )}
          >
            Other Settings
          </h2>
          
          <div className="flex flex-col gap-2">
            {settingsItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => item.onClick?.()}
                aria-label={`${item.label}: ${item.description}`}
                className={cn(
                  "flex w-full items-center gap-4 rounded-xl bg-card p-4 text-left transition-all",
                  "min-h-[72px]",
                  "hover:bg-secondary focus:bg-secondary",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isBlindMode && "min-h-[80px] p-5"
                )}
              >
                <div
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted",
                    "min-h-[48px] min-w-[48px]"
                  )}
                  aria-hidden="true"
                >
                  <item.icon className="h-6 w-6 text-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "font-semibold text-foreground",
                      isBlindMode ? "text-xl" : "text-lg"
                    )}
                  >
                    {item.label}
                  </p>
                  <p
                    className={cn(
                      "text-muted-foreground",
                      isBlindMode ? "text-base" : "text-sm"
                    )}
                  >
                    {item.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
