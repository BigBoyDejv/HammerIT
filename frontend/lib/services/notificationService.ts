import { createClient } from "@/utils/supabase/client";
import type { Database, Json } from "@/lib/database.types";

export type NotificationRow =
  Database["public"]["Tables"]["notifications"]["Row"];
export type NotificationType =
  | "message"
  | "offer"
  | "contract"
  | "verification"
  | "review";

export type NotificationInput = {
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Json | null;
  link?: string | null;
};

export const notificationService = {
  async createNotification(notification: NotificationInput): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase.from("notifications").insert({
      user_id: notification.user_id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      data: notification.data ?? null,
      link: notification.link ?? null,
      read: false,
      created_at: new Date().toISOString(),
    });

    if (error) {
      console.error("Error creating notification:", error);
      throw error;
    }
  },

  async getNotifications(
    userId: string,
    limit = 30,
    offset = 0,
  ): Promise<NotificationRow[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data ?? [];
  },

  async markAsRead(notificationId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", notificationId);

    if (error) throw error;
  },

  async markAllAsRead(userId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", userId)
      .eq("read", false);

    if (error) throw error;
  },

  async getUnreadCount(userId: string): Promise<number> {
    const supabase = createClient();
    const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("read", false);

    if (error) throw error;
    return count ?? 0;
  },

  async deleteNotification(notificationId: string): Promise<void> {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", notificationId);

    if (error) throw error;
  },

  subscribeToNotifications(
    userId: string,
    onNotification: (notification: NotificationRow) => void,
  ) {
    const supabase = createClient();
    return supabase
      .channel(`user-notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          onNotification(payload.new as NotificationRow);
        },
      )
      .subscribe();
  },
};
