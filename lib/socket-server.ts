import { Server } from "socket.io";

declare global {
  var ioServer: Server | undefined;
  var ioServerStarted: boolean | undefined;
}

export interface RealtimeMessagePayload {
  _id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface ChatOpenedPayload {
  conversationId: string;
  userId: string;
}

function ensureSocketServer() {
  if (global.ioServer) {
    console.log("[Socket] Reusing existing socket server on port", process.env.SOCKET_PORT ?? 4001);
    return global.ioServer;
  }

  const port = Number(process.env.SOCKET_PORT ?? 4001);
  console.log("[Socket] Starting new socket server on port", port);
  console.log("[Socket] CORS origins:", process.env.SOCKET_CORS_ORIGIN?.split(",") ?? "*");
  
  const io = new Server(port, {
    cors: {
      origin: process.env.SOCKET_CORS_ORIGIN?.split(",") ?? "*",
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("[Socket] Client connected:", socket.id);
    
    socket.on("join_user", (userId: string) => {
      if (!userId) return;
      socket.join(`user:${userId}`);
      console.log("[Socket] Client joined user room:", `user:${userId}`, "socket:", socket.id);
    });

    socket.on("join_conversation", (conversationId: string) => {
      if (!conversationId) return;
      socket.join(conversationId);
      console.log("[Socket] Client joined conversation:", conversationId, "socket:", socket.id);
    });

    socket.on("send_message", (payload: RealtimeMessagePayload) => {
      if (!payload?.conversationId) return;
      console.log("[Socket] send_message event received for conversation:", payload.conversationId);
      io.to(payload.conversationId).emit("receive_message", payload);
    });
    
    socket.on("disconnect", () => {
      console.log("[Socket] Client disconnected:", socket.id);
    });
  });

  global.ioServer = io;
  global.ioServerStarted = true;
  console.log("[Socket] Socket server initialized successfully");
  return io;
}

export function initSocketServer() {
  return ensureSocketServer();
}

export function emitReceiveMessage(payload: RealtimeMessagePayload) {
  const io = ensureSocketServer();
  console.log("[Socket:emit] Broadcasting receive_message to conversation:", payload.conversationId, "message:", payload._id);
  io.to(payload.conversationId).emit("receive_message", payload);
  console.log("[Socket:emit] Broadcast completed");
}

export function emitChatOpened(payload: ChatOpenedPayload) {
  const io = ensureSocketServer();
  console.log("[Socket:emit] Emitting chat_opened for user:", payload.userId, "conversation:", payload.conversationId);
  io.to(`user:${payload.userId}`).emit("chat_opened", { conversationId: payload.conversationId });
  console.log("[Socket:emit] chat_opened emitted");
}
