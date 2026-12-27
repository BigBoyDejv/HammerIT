import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";
import { notificationService } from "./notificationService";

export type MessageRow = Database["public"]["Tables"]["messages"]["Row"];
export type ConversationRow =
  Database["public"]["Tables"]["conversations"]["Row"];

export type MessageWithSender = MessageRow & {
  sender?: {
    full_name: string;
    avatar_url: string | null;
  } | null;
};

export type ConversationWithMeta = ConversationRow & {
  participant1?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  } | null;
  participant2?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  } | null;
  last_message?: {
    content: string;
    created_at: string | null;
  } | null;
  unread_count?: number;
};

export const messageService = {
  async getOrCreateConversation(
    user1Id: string,
    user2Id: string,
  ): Promise<ConversationRow> {
    const supabase = createClient();
    const [participant_1, participant_2] = [user1Id, user2Id].sort();

    const { data: existing, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("participant_1", participant_1)
      .eq("participant_2", participant_2)
      .maybeSingle();

    if (error) throw error;
    if (existing) return existing;

    const { data: created, error: createError } = await supabase
      .from("conversations")
      .insert({
        participant_1,
        participant_2,
        last_message_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (createError) throw createError;
    return created;
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
  ): Promise<MessageRow> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content,
      })
      .select()
      .single();

    if (error) throw error;

    const { data: conversation } = await supabase
      .from("conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", conversationId)
      .select()
      .single();

    if (conversation) {
      const recipientId =
        conversation.participant_1 === senderId
          ? conversation.participant_2
          : conversation.participant_1;

      const { data: sender } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", senderId)
        .single();

      try {
        await notificationService.createNotification({
          user_id: recipientId,
          type: "message",
          title: sender?.full_name || "Nová správa",
          message:
            content.length > 60 ? `${content.substring(0, 60)}...` : content,
          data: {
            sender_name: sender?.full_name ?? null,
            conversation_id: conversationId,
            sender_id: senderId,
          },
          link: `/messages?user=${senderId}`,
        });
      } catch (err) {
        console.error("Error notifying recipient:", err);
      }
    }

    return data;
  },

  async getMessages(conversationId: string): Promise<MessageWithSender[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("messages")
      .select(
        `
        *,
        sender:profiles!sender_id (
          full_name,
          avatar_url
        )
      `,
      )
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return (data ?? []) as unknown as MessageWithSender[];
  },

  async getUserConversations(userId: string): Promise<ConversationWithMeta[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("conversations")
      .select(
        `
        *,
        participant1:profiles!participant_1 (
          id,
          full_name,
          avatar_url
        ),
        participant2:profiles!participant_2 (
          id,
          full_name,
          avatar_url
        )
      `,
      )
      .or(`participant_1.eq.${userId},participant_2.eq.${userId}`)
      .order("last_message_at", { ascending: false });

    if (error) throw error;

    const list = (data ?? []) as unknown as ConversationWithMeta[];
    const enriched = await Promise.all(
      list.map(async (conversation) => {
        const [{ data: lastMessage }, { count }] = await Promise.all([
          supabase
            .from("messages")
            .select("content, created_at")
            .eq("conversation_id", conversation.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from("messages")
            .select("id", { count: "exact", head: true })
            .eq("conversation_id", conversation.id)
            .neq("sender_id", userId)
            .is("read_at", null),
        ]);

        return {
          ...conversation,
          last_message: lastMessage ?? null,
          unread_count: count ?? 0,
        };
      }),
    );

    return enriched;
  },

  async markAsRead(conversationId: string, userId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase
      .from("messages")
      .update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .neq("sender_id", userId)
      .is("read_at", null);

    if (error) throw error;
  },

  async getUnreadCount(userId: string): Promise<number> {
    const supabase = createClient();
    const { data: conversations, error: convError } = await supabase
      .from("conversations")
      .select("id")
      .or(`participant_1.eq.${userId},participant_2.eq.${userId}`);

    if (convError) throw convError;
    if (!conversations?.length) return 0;

    const { count, error } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .in(
        "conversation_id",
        conversations.map((c) => c.id),
      )
      .neq("sender_id", userId)
      .is("read_at", null);

    if (error) throw error;
    return count ?? 0;
  },

  subscribeToMessages(
    conversationId: string,
    onNewMessage: (message: MessageWithSender) => void,
  ) {
    const supabase = createClient();
    return supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          const messageId = (payload.new as { id: string }).id;
          const { data: fullMessage } = await supabase
            .from("messages")
            .select(
              `
              *,
              sender:profiles!sender_id (
                full_name,
                avatar_url
              )
            `,
            )
            .eq("id", messageId)
            .single();

          if (fullMessage) {
            onNewMessage(fullMessage as unknown as MessageWithSender);
          }
        },
      )
      .subscribe();
  },

  subscribeToReadReceipts(conversationId: string, onUpdate: () => void) {
    const supabase = createClient();
    return supabase
      .channel(`read-receipts:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          onUpdate();
        },
      )
      .subscribe();
  },

  broadcastTyping(conversationId: string, userId: string, userName: string) {
    const supabase = createClient();
    const channel = supabase.channel(`typing:${conversationId}`);
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        channel.send({
          type: "broadcast",
          event: "typing",
          payload: { userId, userName, timestamp: Date.now() },
        });
        window.setTimeout(() => {
          void supabase.removeChannel(channel);
        }, 500);
      }
    });
  },

  subscribeToTyping(
    conversationId: string,
    onTyping: (data: { userId: string; userName: string }) => void,
  ) {
    const supabase = createClient();
    return supabase
      .channel(`typing:${conversationId}`)
      .on("broadcast", { event: "typing" }, (payload) => {
        onTyping(payload.payload as { userId: string; userName: string });
      })
      .subscribe();
  },
};
