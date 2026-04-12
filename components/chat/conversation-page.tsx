"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { getSocketClient, waitForSocketConnection } from "@/lib/socket-client";
import { useChat } from "@/lib/chat-context";

type MessageItem = {
  _id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
  pending?: boolean;
};

interface ConversationPageProps {
  conversationId: string;
}

function formatTime(isoTime: string) {
  const date = new Date(isoTime);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatDate(isoTime: string) {
  const date = new Date(isoTime);
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ConversationPage({ conversationId }: ConversationPageProps) {
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId") ?? "";
  const { setActiveConversationId } = useChat();

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastMessageIdRef = useRef<string>("");

  const messageIds = useMemo(() => new Set(messages.map((m) => m._id)), [messages]);

  // Sort messages by createdAt and group by date
  const messagesByDate = useMemo(() => {
    const sorted = [...messages].sort((a, b) => {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    const groups: Record<string, MessageItem[]> = {};
    sorted.forEach((msg) => {
      const date = formatDate(msg.createdAt);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(msg);
    });
    return groups;
  }, [messages]);

  useEffect(() => {
    setActiveConversationId(conversationId);
    console.log("ConversationPage mounted with conversationId:", conversationId, "userId:", userId);
    return () => setActiveConversationId(null);
  }, [conversationId, setActiveConversationId, userId]);

  // Fetch initial messages
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await fetch(
          `/api/messages/list?conversationId=${encodeURIComponent(conversationId)}`
        );
        const json = await response.json();
        const fetchedMessages = (json?.data?.messages ?? []) as MessageItem[];
        setMessages(fetchedMessages);
        if (fetchedMessages.length > 0) {
          lastMessageIdRef.current = fetchedMessages[fetchedMessages.length - 1]._id;
        }
      } catch (err) {
        setError("Failed to load messages");
      }
    };

    void fetch("/api/socket/init", { method: "POST" });
    void fetchMessages();
  }, [conversationId]);

  // Socket setup for real-time messages
  useEffect(() => {
    let isMounted = true;

    const setupSocket = async () => {
      const socket = await waitForSocketConnection();
      
      if (!isMounted) return;
      
      console.log("[Conversation] Setting up socket listeners for conversationId:", conversationId, "userId:", userId);

      // Join user room if available
      if (userId) {
        socket.emit("join_user", userId);
        console.log("[Conversation] Emitted join_user:", userId);
      }

      // Join conversation room
      socket.emit("join_conversation", conversationId);
      console.log("[Conversation] Emitted join_conversation:", conversationId);

      const onReceiveMessage = (payload: MessageItem) => {
        if (!isMounted) return;
        
        console.log("[Conversation] Received real-time message:", payload._id);
        setMessages((current) => {
          // Check if message already exists (from optimistic UI or duplicate socket event)
          const exists = current.some((item) => item._id === payload._id);
          if (exists) {
            // Update existing message to remove pending state
            return current.map((item) =>
              item._id === payload._id ? { ...payload, pending: false } : item
            );
          }
          // Add new message and sort by createdAt
          const updated = [...current, { ...payload, pending: false }];
          return updated.sort((a, b) => {
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          });
        });
        lastMessageIdRef.current = payload._id;
      };

      socket.on("receive_message", onReceiveMessage);
      console.log("[Conversation] Socket receive_message listener registered");

      return () => {
        socket.off("receive_message", onReceiveMessage);
        console.log("[Conversation] Socket receive_message listener removed");
      };
    };

    setupSocket();

    return () => {
      isMounted = false;
    };
  }, [conversationId, userId]);

  // Auto-scroll to latest message with smooth animation
  useEffect(() => {
    const scrollToBottom = () => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    };

    // Use requestAnimationFrame for smoother scroll
    const timeoutId = setTimeout(scrollToBottom, 50);
    return () => clearTimeout(timeoutId);
  }, [messages]);

  const handleSend = async () => {
    if (!userId.trim()) {
      setError("Missing userId in URL query");
      return;
    }

    const cleanText = text.trim();
    if (!cleanText) return;

    setIsSending(true);
    setError("");

    // Generate optimistic message ID
    const optimisticId = `pending-${Date.now()}`;
    const now = new Date();

    // Add message optimistically
    const optimisticMessage: MessageItem = {
      _id: optimisticId,
      conversationId,
      senderId: userId,
      text: cleanText,
      createdAt: now.toISOString(),
      pending: true,
    };

    setMessages((current) => [...current, optimisticMessage]);
    setText("");

    try {
      const response = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          senderId: userId,
          text: cleanText,
        }),
      });

      console.log("Send message request:", { conversationId, userId, text: cleanText });
      const json = await response.json();

      if (json.status !== "success") {
        // Remove optimistic message on error
        setMessages((current) =>
          current.filter((m) => m._id !== optimisticId)
        );
        setError(json?.data?.message ?? "Failed to send message");
        setText(cleanText); // Restore text for retry
        setIsSending(false);
        return;
      }

      const sentMessage = json?.data?.message as MessageItem;

      // Replace optimistic message with real message (sorted by createdAt)
      setMessages((current) => {
        const updated = current.map((m) =>
          m._id === optimisticId
            ? { ...sentMessage, pending: false }
            : m
        );
        return updated.sort((a, b) => {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        });
      });

      // Note: Socket emission is handled by the backend via emitReceiveMessage
      // All clients in the conversation room (including sender) receive via Socket.IO
      // No need to emit here - backend broadcast is sufficient

      lastMessageIdRef.current = sentMessage._id;
    } catch (err) {
      // Remove optimistic message on error
      setMessages((current) =>
        current.filter((m) => m._id !== optimisticId)
      );
      setError(err instanceof Error ? err.message : "Failed to send message");
      setText(cleanText); // Restore text for retry
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mx-auto flex h-dvh w-full max-w-4xl flex-col bg-background overflow-hidden">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-card px-3 py-2 sm:px-4 sm:py-3 md:px-6 md:py-4">
        <h1 className="text-base font-semibold text-foreground sm:text-lg md:text-xl">Conversation</h1>
      </div>

      {/* Messages Container */}
      <div
        ref={messagesContainerRef}
        className="min-h-0 flex-1 overflow-y-auto bg-background p-3 sm:p-4 md:p-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">No messages yet. Start a conversation!</p>
          </div>
        ) : (
          Object.entries(messagesByDate).map(([date, dateMessages]) => (
            <div key={date} className="space-y-3 sm:space-y-4 mb-4">
              {/* Date separator */}
              <div className="flex items-center justify-center py-3">
                <div className="rounded-full bg-muted px-3 py-1">
                  <p className="text-xs font-medium text-muted-foreground">{date}</p>
                </div>
              </div>

              {/* Messages for this date */}
              <div className="space-y-2">
                {dateMessages.map((message) => {
                  const own = message.senderId === userId;
                  return (
                    <div
                      key={message._id}
                      className={`flex ${own ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`flex max-w-[85%] sm:max-w-[80%] items-end gap-2 ${
                          own ? "flex-row-reverse" : "flex-row"
                        }`}
                      >
                        {/* Message bubble */}
                        <div
                          className={`rounded-2xl px-3 sm:px-4 py-2 wrap-break-word ${
                            own
                              ? "bg-primary text-primary-foreground rounded-br-none"
                              : "bg-muted text-foreground rounded-bl-none"
                          } ${message.pending ? "opacity-60" : "opacity-100"}`}
                        >
                          <p className="wrap-break-word text-xs sm:text-sm md:text-base">{message.text}</p>
                          <div
                            className={`mt-1 flex items-center gap-1 text-xs ${
                              own
                                ? "text-primary-foreground/70"
                                : "text-muted-foreground"
                            }`}
                          >
                            <span>{formatTime(message.createdAt)}</span>
                            {message.pending && (
                              <Loader2 className="size-3 animate-spin" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error message */}
      {error && (
        <div className="shrink-0 border-t border-border bg-destructive/10 px-3 py-2 sm:px-4 md:px-6 text-xs sm:text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Input area */}
      <div className="shrink-0 border-t border-border bg-card p-3 sm:p-4 md:p-6">
        <div className="flex items-center gap-2">
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !isSending) {
                event.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Type a message..."
            aria-label="Message input"
            disabled={isSending}
            className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
          />
          <Button
            type="button"
            onClick={() => void handleSend()}
            disabled={isSending || !text.trim()}
            className="gap-1 sm:gap-2 h-9 sm:h-10 px-3 sm:px-4 text-xs sm:text-sm"
          >
            {isSending ? (
              <>
                <Loader2 className="size-3 sm:size-4 animate-spin" />
                <span className="hidden sm:inline">Sending</span>
              </>
            ) : (
              <span>Send</span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
