"use client"

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react"
import { useAuth } from "./auth-context"

export interface Contact {
  id: string
  name: string
  avatar?: string
  lastMessage?: string
  lastMessageTime?: string
  unreadCount?: number
}

export interface Message {
  id: string
  content: string
  sender: "user" | "contact"
  timestamp: string
  contactId: string
}

interface ChatContextType {
  contacts: Contact[]
  messages: Message[]
  activeContactId: string | null
  activeConversationId: string | null
  isBlindMode: boolean
  isListening: boolean
  voiceFeedback: string
  recognizedText: string
  setActiveContactId: (id: string | null) => void
  setActiveConversationId: (id: string | null) => void
  setIsBlindMode: (value: boolean) => void
  setIsListening: (value: boolean) => void
  setVoiceFeedback: (feedback: string) => void
  setRecognizedText: (text: string) => void
  addContact: (name: string) => void
  sendMessage: (content: string) => void
  refetchContacts: () => Promise<void>
  getActiveContact: () => Contact | undefined
  getContactMessages: (contactId: string) => Message[]
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

const initialContacts: Contact[] = []

const initialMessages: Message[] = []

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [contacts, setContacts] = useState<Contact[]>(initialContacts)
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [activeContactId, setActiveContactId] = useState<string | null>(null)
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [isBlindMode, setIsBlindMode] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [voiceFeedback, setVoiceFeedback] = useState("")
  const [recognizedText, setRecognizedText] = useState("")

  // Extract real ID from prefixed ID (e.g., "conversation:123abc" -> "123abc")
  const getRealId = useCallback((prefixedId: string) => {
    return prefixedId.includes(":") ? prefixedId.split(":")[1] : prefixedId
  }, [])

  // When activeContactId changes, extract real ID and fetch messages
  useEffect(() => {
    if (!activeContactId) {
      setActiveConversationId(null)
      setMessages([])
      return
    }

    const realId = getRealId(activeContactId)
    setActiveConversationId(realId)

    // Fetch messages for this conversation
    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/messages/get?conversationId=${realId}`, {
          credentials: "include",
        })
        if (res.ok) {
          const data = await res.json()
          const formattedMessages: Message[] = data.messages.map((msg: any) => ({
            id: msg.id,
            content: msg.text,
            sender: msg.senderId === user?.id ? "user" : "contact",
            timestamp: new Date(msg.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            contactId: realId,
          }))
          setMessages(formattedMessages)
        }
      } catch (error) {
        console.error("Failed to fetch messages:", error)
      }
    }

    fetchMessages()
  }, [activeContactId, user?.id, getRealId])

  // Fetch user contacts when user logs in
  useEffect(() => {
    if (!user) return

    const fetchContacts = async () => {
      try {
        const res = await fetch(`/api/user/contacts?userId=${user.id}`, {
          credentials: "include",
        })
        if (res.ok) {
          const data = await res.json()
          console.log("Fetched contacts from API:", data.contacts)
          const formattedContacts: Contact[] = data.contacts.map((contact: any) => {
            const contactId = contact.contactUserId
            return {
              id: `contact:${contactId}`,
              name: contact.contactName,
              lastMessage: "",
              lastMessageTime: "",
              unreadCount: 0,
            }
          })
          setContacts(formattedContacts)
        }
      } catch (error) {
        console.error("Failed to fetch contacts:", error)
      }
    }

    fetchContacts()
  }, [user])

  // Fetch user conversations/chats when user logs in
  useEffect(() => {
    if (!user) return

    const fetchConversations = async () => {
      try {
        const res = await fetch(`/api/user/conversations?userId=${user.id}`, {
          credentials: "include",
        })
        if (res.ok) {
          const data = await res.json()
          const formattedContacts: Contact[] = data.conversations.map((conv: any) => ({
            id: `conversation:${conv._id}`,
            name: conv.participantNames,
            lastMessage: conv.lastMessage,
            lastMessageTime: conv.updatedAt ? new Date(conv.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "",
            unreadCount: 0,
          }))
          setContacts((prev) => {
            const merged = [...prev]
            formattedContacts.forEach((newContact) => {
              if (!merged.find((c) => c.id === newContact.id)) {
                merged.push(newContact)
              }
            })
            return merged
          })
        }
      } catch (error) {
        console.error("Failed to fetch conversations:", error)
      }
    }

    fetchConversations()
  }, [user])

  const addContact = useCallback((name: string) => {
    const newContact: Contact = {
      id: Date.now().toString(),
      name,
      lastMessage: "",
      lastMessageTime: "Just now",
      unreadCount: 0,
    }
    setContacts((prev) => [newContact, ...prev])
    setVoiceFeedback(`Contact ${name} added successfully`)
  }, [])

  const refetchContacts = useCallback(async () => {
    if (!user) return

    try {
      const res = await fetch(`/api/user/contacts?userId=${user.id}`, {
        credentials: "include",
      })
      if (res.ok) {
        const data = await res.json()
        const formattedContacts: Contact[] = data.contacts.map((contact: any) => {
          const contactId = contact.contactUserId
          console.log("Refetch Contact from API:", { contactId, contact })
          return {
            id: `contact:${contactId}`,
            name: contact.contactName,
            lastMessage: "",
            lastMessageTime: "",
            unreadCount: 0,
          }
        })
        setContacts(formattedContacts)
      }
    } catch (error) {
      console.error("Failed to refetch contacts:", error)
    }
  }, [user])

  const sendMessage = useCallback(
    async (content: string) => {
      if (!activeConversationId || !content.trim() || !user?.id) return

      const now = new Date()
      const timeString = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      const tempId = `pending-${Date.now()}`

      // Optimistic update: add message to UI immediately
      const newMessage: Message = {
        id: tempId,
        content: content.trim(),
        sender: "user",
        timestamp: timeString,
        contactId: activeConversationId,
      }

      setMessages((prev) => [...prev, newMessage])
      setVoiceFeedback("Message sent")

      // Send to API
      try {
        // If activeConversationId is a contactId (not a conversationId), find or create conversation
        let conversationId = activeConversationId
        if (!activeConversationId.match(/^[0-9a-f]{24}$/i)) {
          // Not a valid MongoDB ID, need to create conversation first
          const contactUserId = activeConversationId.replace("contact:", "")
          
          console.log("Creating conversation with:", { userId: user?.id, contactUserId })
          
          const findRes = await fetch("/api/conversations/findOrCreate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              userId: user.id,
              contactUserId,
            }),
          })
          
          console.log("findOrCreate response status:", findRes.status, "ok:", findRes.ok)
          
          if (findRes.ok) {
            const data = await findRes.json()
            console.log("findOrCreate success response:", data)
            conversationId = data.data?.conversationId
            console.log("Extracted conversationId from response:", { conversationId, data })
            if (!conversationId) {
              console.error("Invalid response from findOrCreate:", data)
              throw new Error("No conversationId in response")
            }
            console.log("Setting activeConversationId to:", conversationId)
            setActiveConversationId(conversationId)
          } else {
            const errorText = await findRes.text()
            console.error("findOrCreate error status:", findRes.status, "body:", errorText)
            let errorData
            try {
              errorData = JSON.parse(errorText)
            } catch {
              errorData = { data: { message: errorText || `HTTP ${findRes.status}` } }
            }
            throw new Error(errorData.data?.message || `Failed to create conversation: ${findRes.status}`)
          }
        }

        console.log("About to send message with:", { conversationId, text: content.trim(), senderId: user?.id })
        console.log("Sending message with conversationId:", conversationId, "senderId:", user?.id)

        const res = await fetch("/api/messages/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            conversationId,
            text: content.trim(),
            senderId: user.id,
          }),
        })

        console.log("Message send response status:", res.status, "ok:", res.ok)

        if (res.ok) {
          const response = await res.json()
          const msgData = response.data?.message
          console.log("Message sent successfully:", msgData)
          // Replace temp message with real message from server
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempId
                ? {
                    ...msg,
                    id: msgData._id,
                    timestamp: new Date(msgData.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                  }
                : msg
            )
          )
        } else {
          // Remove message on error
          const errorText = await res.text()
          console.error("Send message error status:", res.status, "body:", errorText)
          let errorData
          try {
            errorData = JSON.parse(errorText)
          } catch {
            errorData = { data: { message: errorText || `HTTP ${res.status}` } }
          }
          setMessages((prev) => prev.filter((msg) => msg.id !== tempId))
          setVoiceFeedback(errorData.data?.message || `Failed to send message (${res.status})`)
        }
      } catch (error) {
        console.error("Error sending message:", error)
        // Remove message on error
        setMessages((prev) => prev.filter((msg) => msg.id !== tempId))
        setVoiceFeedback("Failed to send message")
      }
    },
    [activeConversationId, user?.id, setActiveConversationId]
  )

  const getActiveContact = useCallback(() => {
    return contacts.find((c) => c.id === activeContactId)
  }, [contacts, activeContactId])

  const getContactMessages = useCallback(
    (contactId: string) => {
      const realId = getRealId(contactId)
      return messages.filter((m) => m.contactId === realId)
    },
    [messages, getRealId]
  )

  return (
    <ChatContext.Provider
      value={{
        contacts,
        messages,
        activeContactId,
        activeConversationId,
        isBlindMode,
        isListening,
        voiceFeedback,
        recognizedText,
        setActiveContactId,
        setActiveConversationId,
        setIsBlindMode,
        setIsListening,
        setVoiceFeedback,
        setRecognizedText,
        addContact,
        refetchContacts,
        sendMessage,
        getActiveContact,
        getContactMessages,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider")
  }
  return context
}
