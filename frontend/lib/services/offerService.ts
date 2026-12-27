import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";
import { unwrapOne } from "@/lib/constants";
import { notificationService } from "./notificationService";

export type OfferRow = Database["public"]["Tables"]["job_offers"]["Row"];

export type OfferWithRelations = OfferRow & {
  craftsman?: {
    full_name: string;
    avatar_url: string | null;
    phone: string | null;
  } | null;
  job?: {
    id: string;
    title: string;
    description: string;
    location: string;
    category: string;
    budget_min: number | null;
    budget_max: number | null;
    status: string;
    client?: {
      full_name: string;
      avatar_url: string | null;
    } | null;
  } | null;
};

export type CreateOfferInput = {
  job_request_id: string;
  craftsman_id: string;
  price: number;
  estimated_duration: string | null;
  message: string;
  status?: "pending" | "accepted" | "rejected";
};

export const offerService = {
  async createOffer(offer: CreateOfferInput): Promise<OfferRow> {
    const supabase = createClient();

    // Remove previous rejected offer so craftsman can submit a new one
    await supabase
      .from("job_offers")
      .delete()
      .eq("job_request_id", offer.job_request_id)
      .eq("craftsman_id", offer.craftsman_id)
      .eq("status", "rejected");

    const { data, error } = await supabase
      .from("job_offers")
      .insert({
        job_request_id: offer.job_request_id,
        craftsman_id: offer.craftsman_id,
        price: offer.price,
        estimated_duration: offer.estimated_duration,
        message: offer.message,
        status: offer.status ?? "pending",
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    // Side effects (notification + initial chat message) wrapped safely
    try {
      const [{ data: job }, { data: craftsman }] = await Promise.all([
        supabase
          .from("job_requests")
          .select("id, title, client_id")
          .eq("id", offer.job_request_id)
          .single(),
        supabase
          .from("profiles")
          .select("full_name")
          .eq("id", offer.craftsman_id)
          .single(),
      ]);

      if (job && craftsman) {
        await notificationService.createNotification({
          user_id: job.client_id,
          type: "offer",
          title: "Nová ponuka na vašu prácu",
          message: `${craftsman.full_name} poslal ponuku na "${job.title}" za ${offer.price} €`,
          data: {
            job_id: offer.job_request_id,
            offer_id: data.id,
            craftsman_name: craftsman.full_name,
          },
          link: `/jobs/${offer.job_request_id}`,
        });

        const [p1, p2] = [offer.craftsman_id, job.client_id].sort();
        let { data: conversation } = await supabase
          .from("conversations")
          .select("id")
          .eq("participant_1", p1)
          .eq("participant_2", p2)
          .maybeSingle();

        if (!conversation) {
          const { data: newConv } = await supabase
            .from("conversations")
            .insert({
              participant_1: p1,
              participant_2: p2,
              last_message_at: new Date().toISOString(),
            })
            .select("id")
            .single();
          conversation = newConv;
        }

        if (conversation) {
          const durationText = offer.estimated_duration
            ? `, odhadovaný čas: ${offer.estimated_duration}`
            : "";
          await supabase.from("messages").insert({
            conversation_id: conversation.id,
            sender_id: offer.craftsman_id,
            content: `Poslal som ponuku na vašu prácu "${job.title}": ${offer.price} €${durationText}\n\nSpráva: ${offer.message}`,
          });
          await supabase
            .from("conversations")
            .update({ last_message_at: new Date().toISOString() })
            .eq("id", conversation.id);
        }
      }
    } catch (err) {
      console.error("Offer background tasks failed:", err);
    }

    return data;
  },

  async updateOfferStatus(
    id: string,
    status: "pending" | "accepted" | "rejected",
    clientId?: string,
  ): Promise<OfferRow> {
    const supabase = createClient();

    const { data: offer, error: fetchError } = await supabase
      .from("job_offers")
      .select(
        `
        *,
        job_request:job_requests(id, title, client_id),
        craftsman:profiles!craftsman_id(full_name)
      `,
      )
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    const jobReq = unwrapOne(
      offer.job_request as
        | { id: string; title: string; client_id: string }
        | { id: string; title: string; client_id: string }[]
        | null,
    );
    const craftsmanProfile = unwrapOne(
      offer.craftsman as { full_name: string } | { full_name: string }[] | null,
    );

    const { data, error } = await supabase
      .from("job_offers")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    const resolvedClientId = clientId ?? jobReq?.client_id ?? "";
    const jobTitle = jobReq?.title ?? "dopyt";
    const craftsmanName = craftsmanProfile?.full_name ?? "remeselník";

    if (status === "accepted" && resolvedClientId) {
      // Reject all other offers for this job
      await supabase
        .from("job_offers")
        .update({ status: "rejected" })
        .eq("job_request_id", offer.job_request_id)
        .neq("id", id);

      const { data: contract, error: contractError } = await supabase
        .from("contracts")
        .insert({
          job_request_id: offer.job_request_id,
          craftsman_id: offer.craftsman_id,
          client_id: resolvedClientId,
          final_price: offer.price,
          status: "active",
          payment_status: "pending",
          started_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (contractError) throw contractError;

      await supabase
        .from("job_requests")
        .update({ status: "in_progress" })
        .eq("id", offer.job_request_id);

      const contractLink = contract?.id ? `/contracts/${contract.id}` : "/contracts";

      try {
        await Promise.all([
          notificationService.createNotification({
            user_id: offer.craftsman_id,
            type: "contract",
            title: "Ponuka prijatá",
            message: `Klient prijal vašu ponuku na prácu "${jobTitle}". Môžete začať pracovať.`,
            data: {
              job_id: offer.job_request_id,
              offer_id: id,
              contract_id: contract?.id ?? null,
            },
            link: contractLink,
          }),
          notificationService.createNotification({
            user_id: resolvedClientId,
            type: "contract",
            title: "Zmluva vytvorená",
            message: `Prijali ste ponuku od ${craftsmanName}. Zmluva bola vytvorená.`,
            data: {
              job_id: offer.job_request_id,
              craftsman_name: craftsmanName,
              contract_id: contract?.id ?? null,
            },
            link: contractLink,
          }),
        ]);

        const [p1, p2] = [offer.craftsman_id, resolvedClientId].sort();
        let { data: conversation } = await supabase
          .from("conversations")
          .select("id")
          .eq("participant_1", p1)
          .eq("participant_2", p2)
          .maybeSingle();

        if (!conversation) {
          const { data: newConv } = await supabase
            .from("conversations")
            .insert({
              participant_1: p1,
              participant_2: p2,
              last_message_at: new Date().toISOString(),
            })
            .select("id")
            .single();
          conversation = newConv;
        }

        if (conversation) {
          await supabase.from("messages").insert({
            conversation_id: conversation.id,
            sender_id: resolvedClientId,
            content: `Vaša ponuka na prácu "${jobTitle}" bola prijatá. Zmluva bola vytvorená a môžeme sa dohodnúť na detaile realizácie.`,
          });
          await supabase
            .from("conversations")
            .update({ last_message_at: new Date().toISOString() })
            .eq("id", conversation.id);
        }
      } catch (err) {
        console.error("Accept offer background tasks failed:", err);
      }
    } else if (status === "rejected") {
      try {
        await notificationService.createNotification({
          user_id: offer.craftsman_id,
          type: "offer",
          title: "Ponuka zamietnutá",
          message: `Klient zamietol vašu ponuku na prácu "${jobTitle}".`,
          data: { job_id: offer.job_request_id },
          link: `/jobs/${offer.job_request_id}`,
        });
      } catch (err) {
        console.error("Error sending rejection notification:", err);
      }
    }

    return data;
  },

  async getOffersForJob(jobRequestId: string): Promise<OfferWithRelations[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("job_offers")
      .select(
        `
        *,
        craftsman:profiles!craftsman_id (
          full_name,
          avatar_url,
          phone
        )
      `,
      )
      .eq("job_request_id", jobRequestId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as unknown as OfferWithRelations[];
  },

  async getMyOffers(craftsmanId: string): Promise<OfferWithRelations[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("job_offers")
      .select(
        `
        *,
        job:job_requests!job_offers_job_request_id_fkey (
          id,
          title,
          description,
          location,
          category,
          budget_min,
          budget_max,
          status,
          client:profiles!job_requests_client_id_fkey (
            full_name,
            avatar_url
          )
        )
      `,
      )
      .eq("craftsman_id", craftsmanId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as unknown as OfferWithRelations[];
  },
};
