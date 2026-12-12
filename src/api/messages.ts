import { api } from "./auth";
import type { UserRole } from "@/types";

export interface ChatContact {
  id: string;
  name: string;
  userID: string;
  role: UserRole;
}

export interface ChatReceipt {
  id: string;
  readAt: string;
  user: ChatContact;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  deletedAt: string | null;
  createdAt: string;
  sender: ChatContact;
  readReceipts: ChatReceipt[];
}

export interface Conversation {
  id: string;
  type: "DIRECT" | "GROUP";
  name: string | null;
  updatedAt: string;
  unreadCount?: number;
  members: Array<{
    userId: string;
    user: ChatContact;
  }>;
  messages: Array<Pick<
    ChatMessage,
    "id" | "content" | "deletedAt" | "senderId" | "createdAt"
  >>;
}

export const getChatContacts = async (search = ""): Promise<ChatContact[]> => {
  const { data } = await api.get<{ contacts: ChatContact[] }>("/messages/contacts", {
    params: search ? { search } : undefined,
  });
  return data.contacts;
};

export const getConversations = async (): Promise<Conversation[]> => {
  const { data } = await api.get<{ conversations: Conversation[] }>(
    "/messages/conversations",
  );
  return data.conversations;
};

export const getUnreadMessagesCount = async (): Promise<number> => {
  const { data } = await api.get<{ count: number }>("/messages/unread-count");
  return data.count;
};

export const startDirectConversation = async (userId: string) => {
  const { data } = await api.post<{ conversation: Conversation }>(
    "/messages/conversations/direct",
    { userId },
  );
  return data.conversation;
};

export const createGroupConversation = async (
  name: string,
  memberIds: string[],
) => {
  const { data } = await api.post<{ conversation: Conversation }>(
    "/messages/conversations/groups",
    { name, memberIds },
  );
  return data.conversation;
};

export const getConversationMessages = async (
  conversationId: string,
): Promise<ChatMessage[]> => {
  const { data } = await api.get<{ messages: ChatMessage[] }>(
    `/messages/conversations/${conversationId}/messages`,
  );
  return data.messages;
};

export const sendChatMessage = async (
  conversationId: string,
  content: string,
): Promise<ChatMessage> => {
  const { data } = await api.post<{ message: ChatMessage }>(
    `/messages/conversations/${conversationId}/messages`,
    { content },
  );
  return data.message;
};

export const deleteChatMessage = async (
  conversationId: string,
  messageId: string,
  scope: "me" | "everyone",
) => {
  const { data } = await api.delete(
    `/messages/conversations/${conversationId}/messages/${messageId}`,
    { data: { scope } },
  );
  return data as { deletedForMe?: boolean; deletedForEveryone?: boolean };
};

export const getChatMessageInfo = async (
  conversationId: string,
  messageId: string,
): Promise<Pick<ChatMessage, "id" | "createdAt" | "deletedAt" | "readReceipts">> => {
  const { data } = await api.get<{ message: Pick<
    ChatMessage,
    "id" | "createdAt" | "deletedAt" | "readReceipts"
  > }>(`/messages/conversations/${conversationId}/messages/${messageId}/info`);
  return data.message;
};
