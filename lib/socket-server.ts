import express from "express"
import { createServer } from "http"
import { Server as SocketIOServer } from "socket.io"

export const createSocketServer = () => {
  const app = express()
  const httpServer = createServer(app)

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
  })

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id)

    // Join user to their conversation rooms
    socket.on("join-conversation", (conversationId: string) => {
      console.log(`Socket ${socket.id} joining conversation ${conversationId}`)
      socket.join(`conversation-${conversationId}`)
    })

    // Leave conversation
    socket.on("leave-conversation", (conversationId: string) => {
      console.log(`Socket ${socket.id} leaving conversation ${conversationId}`)
      socket.leave(`conversation-${conversationId}`)
    })

    // Broadcast new message to all clients in conversation room (including sender)
    socket.on("send-message", (data) => {
      const { conversationId, message } = data
      console.log(`Broadcasting message in conversation ${conversationId}:`, message)
      // Use io.to() to broadcast to all clients in the room, including the sender
      io.to(`conversation-${conversationId}`).emit("message-received", message)
    })

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id)
    })
  })

  return { app, httpServer, io }
}
