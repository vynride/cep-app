'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, UserPlus, Mic, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Contact {
  id: string;
  contactUserId: string;
  name: string;
  phone: string;
  nickname?: string;
}

export default function ContactsListPage() {
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [startingConversationWith, setStartingConversationWith] = useState<string | null>(null);

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const res = await fetch('/api/contacts/list', {
          credentials: 'include',
        });

        if (res.ok) {
          const data = await res.json();
          setContacts(data.contacts || []);
          setFilteredContacts(data.contacts || []);
        } else if (res.status === 401) {
          router.push('/auth');
        } else {
          setError('Failed to load contacts');
        }
      } catch (err) {
        console.error('Error fetching contacts:', err);
        setError('Failed to load contacts');
      } finally {
        setIsLoading(false);
      }
    };

    fetchContacts();
  }, [router]);

  // Filter contacts based on search query
  useEffect(() => {
    const query = searchQuery.toLowerCase();
    const filtered = contacts.filter((contact) => {
      const displayName = (contact.nickname || contact.name).toLowerCase();
      const phone = contact.phone.toLowerCase();
      return displayName.includes(query) || phone.includes(query);
    });
    setFilteredContacts(filtered);
  }, [searchQuery, contacts]);

  const handleAddContact = () => {
    router.push('/contacts/add');
  };

  const handleStartConversation = async (contactUserId: string) => {
    setStartingConversationWith(contactUserId);
    try {
      const res = await fetch('/api/conversations/findOrCreate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ contactUserId }),
      });

      if (res.ok) {
        const data = await res.json();
        router.push(`/conversations/${data.conversationId}`);
      } else {
        setError('Failed to start conversation');
        setStartingConversationWith(null);
      }
    } catch (err) {
      console.error('Error starting conversation:', err);
      setError('Failed to start conversation');
      setStartingConversationWith(null);
    }
  };

  const handleVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Speech recognition not supported in this browser');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.onstart = () => {
      setIsRecording(true);
      setError(null);
    };

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      setIsRecording(false);

      // Find matching contact by name
      const query = transcript.toLowerCase();
      let matchedContact: Contact | undefined;

      // First try exact match
      matchedContact = contacts.find(
        (c) => (c.nickname || c.name).toLowerCase() === query
      );

      // If no exact match, try partial match
      if (!matchedContact) {
        matchedContact = contacts.find((c) =>
          (c.nickname || c.name).toLowerCase().includes(query)
        );
      }

      if (matchedContact) {
        handleStartConversation(matchedContact.contactUserId);
      } else {
        setError(`No contact found with name "${transcript}"`);
      }
    };

    recognition.onerror = () => {
      setError('Failed to recognize speech');
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-card px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className={cn(
            'flex items-center justify-center rounded-full transition-all',
            'h-12 w-12 min-h-[48px] min-w-[48px]',
            'hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          )}
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-bold text-foreground text-xl">Contacts</h1>
          <p className="truncate text-sm text-muted-foreground">
            {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={handleVoiceSearch}
          disabled={isRecording}
          aria-label="Voice search"
          className={cn(
            'flex items-center justify-center rounded-full transition-all',
            'h-12 w-12 min-h-[48px] min-w-[48px]',
            'hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isRecording && 'bg-red-500'
          )}
        >
          <Mic className={cn('h-6 w-6', isRecording && 'animate-pulse')} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={handleAddContact}
          aria-label="Add contact"
          className={cn(
            'flex items-center justify-center rounded-full transition-all',
            'h-12 w-12 min-h-[48px] min-w-[48px]',
            'hover:bg-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          )}
        >
          <UserPlus className="h-6 w-6" aria-hidden="true" />
        </button>
      </header>

      {/* Search Bar */}
      <div className="border-b border-border bg-card px-4 py-3">
        <Input
          type="text"
          placeholder="Search contacts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full"
        />
      </div>

      {/* Content */}
      <main className="flex-1 overflow-y-auto px-4 py-4">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-600 text-sm">
            {error}
          </div>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Loading contacts...</p>
          </div>
        )}

        {!isLoading && !error && filteredContacts.length === 0 && contacts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-lg font-medium text-foreground">No contacts yet</p>
            <p className="mt-2 text-muted-foreground">Add contacts to get started</p>
            <Button onClick={handleAddContact} className="mt-4">
              Add Contact
            </Button>
          </div>
        )}

        {!isLoading && searchQuery && filteredContacts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-lg font-medium text-foreground">No contacts found</p>
            <p className="mt-2 text-muted-foreground">Try a different search</p>
          </div>
        )}

        {!isLoading && filteredContacts.length > 0 && (
          <div className="space-y-2">
            {filteredContacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted flex-shrink-0">
                    <span className="text-sm font-semibold text-muted-foreground">
                      {(contact.name || contact.phone).charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {contact.nickname || contact.name}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{contact.phone}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleStartConversation(contact.contactUserId)}
                  disabled={startingConversationWith === contact.contactUserId}
                  aria-label={`Start conversation with ${contact.nickname || contact.name}`}
                  className={cn(
                    'flex items-center justify-center rounded-full transition-all',
                    'h-12 w-12 min-h-[48px] min-w-[48px]',
                    'hover:bg-primary hover:text-primary-foreground',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    startingConversationWith === contact.contactUserId && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
