type VoiceSessionState = "idle" | "awaiting_number";

export interface VoiceSession {
  state: VoiceSessionState;
  pendingContactName?: string;
  activeConversationId?: string;
  updatedAt: number;
}

const SESSION_TTL_MS = 10 * 60 * 1000;
const sessions = new Map<string, VoiceSession>();

function pruneExpiredSessions() {
  const now = Date.now();

  for (const [key, value] of sessions.entries()) {
    if (now - value.updatedAt > SESSION_TTL_MS) {
      sessions.delete(key);
    }
  }
}

export function getVoiceSession(userId: string) {
  pruneExpiredSessions();
  return sessions.get(userId);
}

export function setVoiceSession(userId: string, partial: Partial<VoiceSession>) {
  const previous = sessions.get(userId);
  const next: VoiceSession = {
    state: partial.state ?? previous?.state ?? "idle",
    pendingContactName: partial.pendingContactName ?? previous?.pendingContactName,
    activeConversationId: partial.activeConversationId ?? previous?.activeConversationId,
    updatedAt: Date.now(),
  };

  sessions.set(userId, next);
  return next;
}

export function clearVoiceSession(userId: string) {
  sessions.delete(userId);
}
