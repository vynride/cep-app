"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChat } from "@/lib/chat-context";

type ContactItem = {
  _id: string;
  contactUserId: string;
  conversationId: string;
  name: string;
  phone: string;
};

type VoiceResponse = {
  status: string;
  action: string;
  data?: {
    message?: string;
    state?: string;
    pendingName?: string;
    conversationId?: string;
  };
};

export function ContactsPage() {
  const router = useRouter();
  const { activeConversationId } = useChat();
  const [userId, setUserId] = useState("");
  const [search, setSearch] = useState("");
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const RecognitionClass = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!RecognitionClass) return;

    const recognition = new RecognitionClass();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = async (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (!transcript.trim()) return;

      setFeedback(`Heard: ${transcript}`);
      await runVoiceCommand(transcript);
    };

    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognitionRef.current = recognition;
  }, []);

  useEffect(() => {
    const fetchContacts = async () => {
      if (!userId.trim()) {
        setContacts([]);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(`/api/contacts/list?userId=${encodeURIComponent(userId)}`);
        const json = await response.json();
        setContacts(json?.data?.contacts ?? []);
      } finally {
        setLoading(false);
      }
    };

    void fetchContacts();
  }, [userId]);

  const filteredContacts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return contacts;

    return contacts.filter((item) => {
      const name = item.name.toLowerCase();
      const phone = item.phone.toLowerCase();
      return name.includes(needle) || phone.includes(needle);
    });
  }, [contacts, search]);

  const handleStartConversation = (conversationId: string) => {
    if (!userId.trim()) {
      setFeedback("Please provide userId first");
      return;
    }

    router.push(`/conversations/${conversationId}?userId=${encodeURIComponent(userId)}`);
  };

  const runVoiceCommand = async (commandText: string) => {
    if (!userId.trim()) {
      setFeedback("Please provide userId before voice commands");
      return;
    }

    const response = await fetch("/api/voice/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        userId, 
        commandText,
        activeConversationId: activeConversationId || undefined,
      }),
    });

    const json: VoiceResponse = await response.json();

    if (json.action === "open_chat" && json.data?.conversationId) {
      router.push(`/conversations/${json.data.conversationId}?userId=${encodeURIComponent(userId)}`);
      return;
    }

    setFeedback(json.data?.message ?? `${json.status}: ${json.action}`);

    if (json.action === "save_contact" && json.data?.state === "completed") {
      const contactsResponse = await fetch(`/api/contacts/list?userId=${encodeURIComponent(userId)}`);
      const contactsJson = await contactsResponse.json();
      setContacts(contactsJson?.data?.contacts ?? []);
    }
  };

  const handleMicClick = () => {
    if (!recognitionRef.current) {
      setFeedback("Speech recognition is not supported in this browser");
      return;
    }

    setIsListening(true);
    recognitionRef.current.start();
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 p-3 sm:gap-4 sm:p-4 md:p-8">
      <h1 className="text-xl font-semibold sm:text-2xl">Contacts</h1>

      <div className="grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-[1fr_auto]">
        <Input
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          placeholder="Enter current userId"
          aria-label="Current user id"
          className="h-10 sm:h-11 text-sm"
        />
        <Button 
          type="button" 
          onClick={handleMicClick} 
          className="gap-2 h-10 sm:h-11 text-xs sm:text-sm" 
          variant={isListening ? "destructive" : "default"}
        >
          <Mic className="size-4" />
          <span className="hidden sm:inline">{isListening ? "Listening..." : "Voice Command"}</span>
          <span className="inline sm:hidden">{isListening ? "..." : "Voice"}</span>
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or phone"
          className="pl-10 h-10 sm:h-11 text-sm"
          aria-label="Search contacts"
        />
      </div>

      {feedback ? <p className="text-xs sm:text-sm text-muted-foreground">{feedback}</p> : null}

      <div className="rounded-lg border">
        {loading ? <p className="p-4 text-xs sm:text-sm text-muted-foreground">Loading contacts...</p> : null}
        {!loading && !filteredContacts.length ? <p className="p-4 text-xs sm:text-sm text-muted-foreground">No contacts found</p> : null}
        {!loading && filteredContacts.length ? (
          <ul className="divide-y">
            {filteredContacts.map((contact) => (
              <li key={contact._id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 p-3 sm:p-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm sm:text-base truncate">{contact.name}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">{contact.phone}</p>
                </div>
                <Button 
                  type="button" 
                  onClick={() => void handleStartConversation(contact.contactUserId)}
                  className="w-full sm:w-auto text-xs sm:text-sm h-9 sm:h-10"
                >
                  Start Chat
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
versation