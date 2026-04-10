'use client';

import { useState, useEffect } from 'react';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { ChatScreen } from '@/components/chat/chat-screen';
import { useSocket } from '@/hooks/use-socket';
import type { Message } from '@/components/chat/chat-bubble';
import { useAccessibility } from '@/contexts/accessibility-context';

interface ConversationPageProps {
  params: Promise<{ id: string }>;
}

export default function ConversationPage({ params }: ConversationPageProps) {
  const router = useRouter();
  const { id: conversationId } = use(params);
  const { isBlindMode } = useAccessibility();
  const { joinConversation, leaveConversation, sendMessage, onMessageReceived } = useSocket();

  const [messages, setMessages] = useState<Message[]>([]);
  const [contactName, setContactName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Listen for incoming messages via Socket.io
  useEffect(() => {
    const unsubscribe = onMessageReceived((receivedMessage: any) => {
      console.log('Message received via socket:', receivedMessage);
      // Format the received message to match Message interface
      // Determine if this message was sent by current user based on sender ID
      const isSent = receivedMessage.senderId?.toString() === currentUserId?.toString();
      
      const formattedMessage: Message = {
        id: receivedMessage.id || receivedMessage._id,
        content: receivedMessage.content || receivedMessage.text,
        senderName: receivedMessage.senderName || 'Unknown',
        timestamp: receivedMessage.timestamp ? (typeof receivedMessage.timestamp === 'string' ? new Date(receivedMessage.timestamp) : receivedMessage.timestamp) : new Date(),
        isSent,
        isRead: receivedMessage.isRead,
      };
      
      setMessages((prev) => {
        // Avoid duplicates
        if (prev.some((msg) => msg.id === formattedMessage.id)) {
          return prev;
        }
        return [...prev, formattedMessage];
      });
    });

    return () => {
      unsubscribe?.();
    };
  }, [onMessageReceived, currentUserId]);

  // Fetch conversation details and messages on load
  useEffect(() => {
    const fetchConversationData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Check auth and get current user ID
        const authRes = await fetch('/api/auth/check', {
          credentials: 'include',
        });

        if (!authRes.ok) {
          router.push('/auth');
          return;
        }

        const authData = await authRes.json();
        setCurrentUserId(authData.userId);

        // Fetch conversation details to get contact name
        const convRes = await fetch(`/api/conversations/${conversationId}`, {
          credentials: 'include',
        });

        if (!convRes.ok) {
          if (convRes.status === 401) {
            router.push('/auth');
            return;
          }
          const errorData = await convRes.json();
          console.error('Failed to fetch conversation:', convRes.status, errorData);
          throw new Error(errorData.error || 'Failed to fetch conversation');
        }

        const convData = await convRes.json();
        setContactName(convData.contactName || 'Unknown');

        // Fetch messages
        const msgRes = await fetch(`/api/conversations/${conversationId}/messages`, {
          credentials: 'include',
        });

        if (msgRes.ok) {
          const msgData = await msgRes.json();
          const sortedMessages = (msgData.messages || []).sort(
            (a: any, b: any) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

          // Format messages for ChatBubble component
          const formattedMessages = sortedMessages.map((msg: any) => ({
            id: msg.id || msg._id,
            content: msg.text || msg.content,
            senderName: msg.senderName || 'Unknown',
            timestamp: typeof msg.createdAt === 'string' ? new Date(msg.createdAt) : msg.createdAt,
            isSent: msg.senderId?.toString() === currentUserId?.toString(),
          }));

          setMessages(formattedMessages);
        } else if (msgRes.status === 401) {
          router.push('/auth');
        } else {
          // Empty messages is not an error - it's a new conversation
          console.warn('No messages found, continuing with empty conversation');
          setMessages([]);
        }

        // Join conversation room for real-time updates
        joinConversation(conversationId);
      } catch (err) {
        console.error('Error fetching conversation data:', err);
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Failed to load conversation');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchConversationData();

    // Cleanup: leave conversation when component unmounts
    return () => {
      leaveConversation(conversationId);
    };
  }, [conversationId, router, joinConversation, leaveConversation, currentUserId]);

  const handleSendMessage = async (content: string) => {
    if (!content.trim()) return;

    setError(null);

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          conversationId,
          text: content.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to send message');
        return;
      }

      const newMessage: Message = {
        id: data.message.id || data.message._id,
        content: data.message.text,
        senderName: data.message.senderName,
        timestamp: typeof data.message.createdAt === 'string' ? new Date(data.message.createdAt) : data.message.createdAt,
        isSent: true,
      };

      // Add to local state immediately (optimistic update)
      setMessages((prev) => [...prev, newMessage]);

      // Emit message through Socket.io to broadcast to all connected clients
      sendMessage(conversationId, {
        id: newMessage.id,
        content: newMessage.content,
        senderName: newMessage.senderName,
        timestamp: newMessage.timestamp,
        senderId: currentUserId, // Include sender ID so receiving clients can determine isSent
        isSent: true, // Mark as sent from sender's perspective
        conversationId,
      });
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading conversation...</p>
      </div>
    );
  }

  if (!currentUserId) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Please log in</p>
      </div>
    );
  }

  return (
    <ChatScreen
      contactName={contactName || 'Conversation'}
      messages={messages}
      onSendMessage={handleSendMessage}
      onBack={() => router.back()}
      isBlindMode={isBlindMode}
    />
  );
}
