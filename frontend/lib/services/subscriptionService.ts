import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";

export type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];

export const subscriptionService = {
  async getSubscription(userId: string): Promise<Subscription | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching subscription:", error);
      return null;
    }
    return data;
  },

  checkAccess(subscription: Subscription | null): boolean {
    if (!subscription) return false;
    const now = new Date();

    if (subscription.status === "active") return true;
    if (subscription.status === "trialing") {
      return new Date(subscription.trial_end) > now;
    }
    if (
      subscription.status === "canceled" ||
      subscription.status === "past_due"
    ) {
      return new Date(subscription.current_period_end) > now;
    }
    return false;
  },

  async activateSubscription(userId: string): Promise<void> {
    const supabase = createClient();
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const { error } = await supabase.from("subscriptions").upsert(
      {
        user_id: userId,
        status: "active",
        current_period_end: nextMonth.toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    if (error) throw error;
  },
};
