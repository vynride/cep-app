"use client"

import { useEffect, useRef, useCallback } from "react"
import { io, Socket } from "socket.io-client"

let socketInstance: Socket | null = null
const messageCallbacks: Set<(message: any) => void> = new Set()

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    // Initialize socket connection if not already done
    if (!socketInstance) {
      // Determine the Socket.io server URL
      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001"
      
      socketInstance = io(socketUrl, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        transports: ["websocket", "polling"],
      })

      socketInstance.on("connect", () => {
        console.log("Socket connected:", socketInstance?.id)
      })

      socketInstance.on("disconnect", () => {
        console.log("Socket disconnected")
      })

      socketInstance.on("connect_error", (error) => {
        console.error("Socket connection error:", error)
      })

      // Set up global message listener
      socketInstance.on("message-received", (message: any) => {
        console.log("Message broadcast to all listeners:", message)
        messageCallbacks.forEach((callback) => {
          callback(message)
        })
      })
    }

    socketRef.current = socketInstance

    return () => {
      // Don't disconnect on unmount as we want to keep the connection alive
    }
  }, [])

  const joinConversation = useCallback((conversationId: string) => {
    if (socketRef.current) {
      socketRef.current.emit("join-conversation", conversationId)
    }
  }, [])

  const leaveConversation = useCallback((conversationId: string) => {
    if (socketRef.current) {
      socketRef.current.emit("leave-conversation", conversationId)
    }
  }, [])

  const sendMessage = useCallback(
    (conversationId: string, message: any) => {
      if (socketRef.current) {
        socketRef.current.emit("send-message", {
          conversationId,
          message,
        })
      }
    },
    []
  )

  const onMessageReceived = useCallback(
    (callback: (message: any) => void) => {
      // Add callback to set
      messageCallbacks.add(callback)

      // Return cleanup function
      return () => {
        messageCallbacks.delete(callback)
      }
    },
    []
  )

  return {
    socket: socketRef.current,
    joinConversation,
    leaveConversation,
    sendMessage,
    onMessageReceived,
  }
}
