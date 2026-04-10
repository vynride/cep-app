import { createSocketServer } from "./lib/socket-server"

const PORT = parseInt(process.env.SOCKET_PORT || "3002", 10)

async function startServer() {
  const { app, httpServer } = createSocketServer()

  console.log(`Starting Socket.io server on port ${PORT}...`)
  httpServer.listen(PORT, () => {
    console.log(`Socket.io server running on http://localhost:${PORT}`)
  })

  httpServer.on("error", (error) => {
    console.error("Server error:", error)
    process.exit(1)
  })
}

startServer().catch((error) => {
  console.error("Failed to start server:", error)
  process.exit(1)
})
