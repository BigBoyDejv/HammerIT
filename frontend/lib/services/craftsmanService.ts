import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";

export type CraftsmanRow =
  Database["public"]["Tables"]["craftsman_profiles"]["Row"];

export type CraftsmanWithProfile = CraftsmanRow & {
  user?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    phone: string | null;
    bio: string | null;
    email?: string | null;
    is_verified?: boolean;
  } | null;
};

export type CraftsmanFilters = {
  specialization?: string;
  minRate?: number;
  maxRate?: number;
  verified?: boolean;
};

export const craftsmanService = {
  async getAllCraftsmen(
    filters?: CraftsmanFilters,
  ): Promise<CraftsmanWithProfile[]> {
    const supabase = createClient();
    let query = supabase.from("craftsman_profiles").select(
      `
        *,
        user:profiles!craftsman_profiles_user_id_fkey (
          id,
          full_name,
          avatar_url,
          phone,
          bio,
          is_verified
        )
      `,
    );

    if (filters?.specialization) {
      query = query.contains("specialization", [filters.specialization]);
    }
    if (filters?.minRate !== undefined) {
      query = query.gte("hourly_rate", filters.minRate);
    }
    if (filters?.maxRate !== undefined) {
      query = query.lte("hourly_rate", filters.maxRate);
    }
    if (filters?.verified) {
      query = query.eq("verified", true);
    }

    const { data, error } = await query.order("rating_avg", {
      ascending: false,
    });
    if (error) throw error;
    return (data ?? []) as unknown as CraftsmanWithProfile[];
  },

  async getCraftsmanById(userId: string): Promise<CraftsmanWithProfile> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("craftsman_profiles")
      .select(
        `
        *,
        user:profiles!craftsman_profiles_user_id_fkey (
          id,
          full_name,
          avatar_url,
          phone,
          bio,
          email,
          is_verified
        )
      `,
      )
      .eq("user_id", userId)
      .single();

    if (error) throw error;
    return data as unknown as CraftsmanWithProfile;
  },

  async updateCraftsmanProfile(
    userId: string,
    updates: {
      specialization?: string[];
      hourly_rate?: number | null;
      transport_rate?: number | null;
      years_experience?: number | null;
    },
  ): Promise<CraftsmanRow> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("craftsman_profiles")
      .upsert(
        {
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};
