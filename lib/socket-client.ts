import { io, type Socket } from "socket.io-client";

let socketInstance: Socket | null = null;
let isConnecting = false;
let isConnected = false;

export function getSocketClient(): Socket {
  if (socketInstance) {
    console.log("[SocketClient] Reusing existing socket connection, connected:", isConnected);
    return socketInstance;
  }

  if (isConnecting) {
    console.log("[SocketClient] Socket connection in progress, waiting...");
    return socketInstance!;
  }

  const baseUrl = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4001";
  console.log("[SocketClient] Creating new socket connection to:", baseUrl);
  
  isConnecting = true;
  socketInstance = io(baseUrl, {
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });
  
  socketInstance.on("connect", () => {
    isConnected = true;
    console.log("[SocketClient] ✓ Connected to socket server, socket ID:", socketInstance?.id);
  });
  
  socketInstance.on("connect_error", (error) => {
    console.error("[SocketClient] Connection error:", error);
  });
  
  socketInstance.on("disconnect", () => {
    isConnected = false;
    console.log("[SocketClient] Disconnected from socket server");
  });
  
  socketInstance.on("chat_opened", (data) => {
    console.log("[SocketClient] Received chat_opened event:", data);
  });

  isConnecting = false;
  return socketInstance;
}

export function waitForSocketConnection(): Promise<Socket> {
  return new Promise((resolve) => {
    const socket = getSocketClient();
    if (socket.connected) {
      console.log("[SocketClient] Socket already connected");
      resolve(socket);
      return;
    }
    console.log("[SocketClient] Waiting for socket connection...");
    socket.once("connect", () => {
      console.log("[SocketClient] Socket connection established");
      resolve(socket);
    });
  });
}

export function isSocketConnected(): boolean {
  return isConnected && !!socketInstance?.connected;
}

export function resetSocketClient(): void {
  if (socketInstance) {
    console.log("[SocketClient] Resetting socket connection");
    socketInstance.disconnect();
    socketInstance = null;
    isConnected = false;
  }
}
