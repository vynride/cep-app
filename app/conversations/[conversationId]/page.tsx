import { ConversationPage } from "@/components/chat/conversation-page";

interface PageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { conversationId } = await params;

  return <ConversationPage conversationId={conversationId} />;
}
