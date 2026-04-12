import { NextResponse } from "next/server";
import { initSocketServer } from "@/lib/socket-server";

export async function POST() {
  console.log("[API] Socket init endpoint called");
  const io = initSocketServer();
  const port = Number(process.env.SOCKET_PORT ?? 4001);
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4001";

  console.log("[API] Socket server running:", Boolean(io), "Port:", port, "URL:", socketUrl);

  return NextResponse.json({
    status: "success",
    action: "socket_init",
    data: {
      running: Boolean(io),
      port,
      socketUrl,
    },
  });
}
