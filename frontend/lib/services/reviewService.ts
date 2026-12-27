import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";

export type ReviewRow = Database["public"]["Tables"]["reviews"]["Row"];

export type ReviewWithReviewer = ReviewRow & {
  reviewer?: {
    full_name: string;
    avatar_url: string | null;
  } | null;
};

export const reviewService = {
  async createReview(review: {
    contract_id: string;
    reviewer_id: string;
    reviewed_id: string;
    rating: number;
    comment: string | null;
  }): Promise<ReviewRow> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("reviews")
      .insert({
        ...review,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    // Recalculate rating_avg & total_jobs cleanly without untyped RPC
    try {
      const [{ data: allReviews }, { count: completedCount }] =
        await Promise.all([
          supabase
            .from("reviews")
            .select("rating")
            .eq("reviewed_id", review.reviewed_id),
          supabase
            .from("contracts")
            .select("id", { count: "exact", head: true })
            .eq("craftsman_id", review.reviewed_id)
            .eq("status", "completed"),
        ]);

      const ratings = allReviews ?? [];
      const avgRating =
        ratings.length > 0
          ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
          : 0;

      await supabase
        .from("craftsman_profiles")
        .update({
          rating_avg: Number(avgRating.toFixed(2)),
          total_jobs: completedCount ?? 0,
        })
        .eq("user_id", review.reviewed_id);
    } catch (err) {
      console.error("Failed updating craftsman aggregate rating:", err);
    }

    return data;
  },

  async getReviewsForCraftsman(
    craftsmanId: string,
  ): Promise<ReviewWithReviewer[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select(
        `
        *,
        reviewer:profiles!reviewer_id (
          full_name,
          avatar_url
        )
      `,
      )
      .eq("reviewed_id", craftsmanId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as unknown as ReviewWithReviewer[];
  },

  async hasReviewedContract(
    contractId: string,
    reviewerId: string,
  ): Promise<boolean> {
    const supabase = createClient();
    const { data } = await supabase
      .from("reviews")
      .select("id")
      .eq("contract_id", contractId)
      .eq("reviewer_id", reviewerId)
      .maybeSingle();

    return Boolean(data?.id);
  },
};
