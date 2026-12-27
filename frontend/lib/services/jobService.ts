import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";

export type JobRow = Database["public"]["Tables"]["job_requests"]["Row"];
export type JobInsert = Database["public"]["Tables"]["job_requests"]["Insert"];
export type JobUpdate = Database["public"]["Tables"]["job_requests"]["Update"];
export type OfferRow = Database["public"]["Tables"]["job_offers"]["Row"];

export type JobWithClient = JobRow & {
  client?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    phone?: string | null;
  } | null;
};

export type JobDetailOffer = OfferRow & {
  craftsman?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    phone: string | null;
  } | null;
};

export type JobDetail = JobWithClient & {
  job_offers?: JobDetailOffer[];
};

export type JobFilters = {
  category?: string;
  location?: string;
  minBudget?: number;
  maxBudget?: number;
  status?: string;
  craftsmanId?: string;
};

export const jobService = {
  async getAllJobs(filters?: JobFilters): Promise<JobWithClient[]> {
    const supabase = createClient();
    let query = supabase
      .from("job_requests")
      .select(
        `
        *,
        client:profiles!client_id (
          full_name,
          avatar_url
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (filters?.category) {
      query = query.eq("category", filters.category);
    }
    if (filters?.location) {
      query = query.ilike("location", `%${filters.location}%`);
    }
    if (filters?.minBudget !== undefined) {
      query = query.gte("budget_min", filters.minBudget);
    }
    if (filters?.maxBudget !== undefined) {
      query = query.lte("budget_max", filters.maxBudget);
    }
    if (filters?.status) {
      query = query.eq("status", filters.status);
    } else {
      query = query.eq("status", "open");
    }

    const { data, error } = await query;
    if (error) throw error;

    let jobs = (data ?? []) as unknown as JobWithClient[];

    if (filters?.craftsmanId && jobs.length > 0) {
      const { data: offers } = await supabase
        .from("job_offers")
        .select("job_request_id, status")
        .eq("craftsman_id", filters.craftsmanId);

      if (offers && offers.length > 0) {
        const offerStatusByJob = new Map<string, string>();
        offers.forEach((offer) => {
          offerStatusByJob.set(offer.job_request_id, offer.status);
        });

        jobs = jobs.filter((job) => {
          const status = offerStatusByJob.get(job.id);
          return status !== "pending" && status !== "accepted";
        });
      }
    }

    return jobs;
  },

  async getJobById(id: string): Promise<JobDetail> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("job_requests")
      .select(
        `
        *,
        client:profiles!client_id (
          id,
          full_name,
          avatar_url,
          phone
        ),
        job_offers (
          id,
          job_request_id,
          craftsman_id,
          price,
          estimated_duration,
          message,
          status,
          created_at,
          updated_at,
          craftsman:profiles!craftsman_id (
            id,
            full_name,
            avatar_url,
            phone
          )
        )
      `,
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as unknown as JobDetail;
  },

  async createJob(job: JobInsert): Promise<JobRow> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("job_requests")
      .insert(job)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateJob(id: string, updates: JobUpdate): Promise<JobRow> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("job_requests")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getMyJobs(userId: string): Promise<JobRow[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("job_requests")
      .select("*")
      .eq("client_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data ?? [];
  },
};
