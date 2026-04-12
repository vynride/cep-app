"use client"

import { useState, type FormEvent } from "react"
import { Mic, Plus, UserPlus, AlertCircle, CheckCircle } from "lucide-react"
import { useChat } from "@/lib/chat-context"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

export function AddContactDialog() {
  const { isBlindMode, setVoiceFeedback, refetchContacts } = useChat()
  const { user } = useAuth()
  const { toast } = useToast()
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim() || !user?.id) return

    setIsLoading(true)
    try {
      const response = await fetch("/api/contacts/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          userId: user.id,
          name: name.trim(),
          phone: phone.trim(),
        }),
      })

      const result = await response.json()

      console.log("Create contact response:", result);
      
      if (!response.ok) {
        toast({
          variant: "destructive",
          title: "Error",
          description: result.data?.message || "Failed to add contact",
        })
        return
      }
      window.location.href = `/`;
      
      // Refresh contacts list immediately
      await refetchContacts()

      setName("")
      setPhone("")
      setOpen(false)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add contact",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleVoiceAdd = () => {
    setVoiceFeedback("Say: Save contact [name]")
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size={isBlindMode ? "lg" : "sm"}
          className={cn("gap-1 sm:gap-2", isBlindMode && "text-lg")}
          aria-label="Add new contact"
        >
          <Plus className="size-4 sm:size-5" />
          <span className="hidden sm:inline">Add Contact</span>
          <span className="inline sm:hidden">Add</span>
        </Button>
      </DialogTrigger>
      <DialogContent className={cn("w-[95vw] sm:max-w-md", isBlindMode && "p-8")}>
        <DialogHeader>
          <DialogTitle className={cn("text-lg sm:text-xl", isBlindMode && "text-2xl")}>
            Add New Contact
          </DialogTitle>
          <DialogDescription className={cn("text-xs sm:text-sm", isBlindMode && "text-lg")}>
            Enter contact name and phone number or use voice.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-6">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="contact-name"
              className={cn(
                "font-medium text-foreground text-sm",
                isBlindMode ? "text-lg" : ""
              )}
            >
              Contact Name
            </label>
            <Input
              id="contact-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter name..."
              className={cn("h-10 sm:h-11 text-sm", isBlindMode && "h-14 text-lg")}
              autoComplete="off"
              disabled={isLoading}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="contact-phone"
              className={cn(
                "font-medium text-foreground text-sm",
                isBlindMode ? "text-lg" : ""
              )}
            >
              Phone Number
            </label>
            <Input
              id="contact-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number..."
              className={cn("h-10 sm:h-11 text-sm", isBlindMode && "h-14 text-lg")}
              autoComplete="off"
              disabled={isLoading}
              type="tel"
            />
          </div>
          <div className="flex flex-col gap-2 sm:gap-3 sm:flex-row">
            <Button
              type="submit"
              disabled={!name.trim() || !phone.trim() || isLoading || !user?.id}
              className={cn("flex-1 gap-1 sm:gap-2 h-10 sm:h-11 text-xs sm:text-sm", isBlindMode && "h-14 text-lg")}
            >
              <UserPlus className="size-4 sm:size-5" />
              <span className="hidden sm:inline">{isLoading ? "Adding..." : "Save Contact"}</span>
              <span className="inline sm:hidden">{isLoading ? "..." : "Save"}</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleVoiceAdd}
              disabled={isLoading}
              className={cn("flex-1 gap-1 sm:gap-2 h-10 sm:h-11 text-xs sm:text-sm", isBlindMode && "h-14 text-lg")}
            >
              <Mic className="size-4 sm:size-5" />
              <span className="hidden sm:inline">Add via Voice</span>
              <span className="inline sm:hidden">Voice</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
