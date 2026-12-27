import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";
import { unwrapOne } from "@/lib/constants";
import { notificationService } from "./notificationService";

export type ContractRow = Database["public"]["Tables"]["contracts"]["Row"];

export type ContractWithRelations = ContractRow & {
  job?: {
    id: string;
    title: string;
    description: string;
    category: string;
    location: string;
    budget_min: number | null;
    budget_max: number | null;
    status: string;
  } | null;
  client?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    phone: string | null;
  } | null;
  craftsman?: {
    id?: string;
    full_name: string;
    avatar_url: string | null;
    phone: string | null;
  } | null;
};

export const contractService = {
  async getContractById(contractId: string): Promise<ContractWithRelations> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("contracts")
      .select(
        `
        *,
        job:job_requests (*),
        client:profiles!client_id (id, full_name, avatar_url, phone),
        craftsman:profiles!craftsman_id (id, full_name, avatar_url, phone)
      `,
      )
      .eq("id", contractId)
      .single();

    if (error) throw error;
    return data as unknown as ContractWithRelations;
  },

  async reportFinished(contractId: string): Promise<ContractRow> {
    const supabase = createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("contracts")
      .select("*, job:job_requests(title)")
      .eq("id", contractId)
      .single();

    if (fetchError) throw fetchError;

    const { data, error } = await supabase
      .from("contracts")
      .update({ status: "pending_confirmation" })
      .eq("id", contractId)
      .select()
      .single();

    if (error) throw error;

    const jobTitle =
      unwrapOne(
        existing.job as { title: string } | { title: string }[] | null,
      )?.title ?? "zákazka";

    try {
      await notificationService.createNotification({
        user_id: data.client_id,
        type: "contract",
        title: "Práca je nahlásená ako hotová",
        message: `Remeselník dokončil prácu "${jobTitle}". Prosím, skontrolujte ju a potvrďte.`,
        data: { contract_id: contractId },
        link: `/contracts/${contractId}`,
      });
    } catch (err) {
      console.error("Error notifying client:", err);
    }

    return data;
  },

  async confirmFinished(contractId: string): Promise<ContractRow> {
    const supabase = createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("contracts")
      .select("*, job:job_requests(title)")
      .eq("id", contractId)
      .single();

    if (fetchError) throw fetchError;

    const { data, error } = await supabase
      .from("contracts")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", contractId)
      .select()
      .single();

    if (error) throw error;

    await supabase
      .from("job_requests")
      .update({ status: "completed" })
      .eq("id", data.job_request_id);

    const jobTitle =
      unwrapOne(
        existing.job as { title: string } | { title: string }[] | null,
      )?.title ?? "zákazka";

    try {
      await notificationService.createNotification({
        user_id: data.craftsman_id,
        type: "contract",
        title: "Práca bola potvrdená",
        message: `Klient potvrdil dokončenie práce "${jobTitle}".`,
        data: { contract_id: contractId },
        link: `/contracts/${contractId}`,
      });
    } catch (err) {
      console.error("Error notifying craftsman:", err);
    }

    return data;
  },

  async raiseDispute(contractId: string, reason: string): Promise<ContractRow> {
    const supabase = createClient();
    const { data: existing, error: fetchError } = await supabase
      .from("contracts")
      .select("*, job:job_requests(title)")
      .eq("id", contractId)
      .single();

    if (fetchError) throw fetchError;

    const { data, error } = await supabase
      .from("contracts")
      .update({ status: "disputed" })
      .eq("id", contractId)
      .select()
      .single();

    if (error) throw error;

    const jobTitle =
      unwrapOne(
        existing.job as { title: string } | { title: string }[] | null,
      )?.title ?? "zákazka";

    try {
      await notificationService.createNotification({
        user_id: data.craftsman_id,
        type: "contract",
        title: "Reklamácia k práci",
        message: `Klient nahlásil problém s prácou "${jobTitle}". Dôvod: ${reason}`,
        data: { contract_id: contractId },
        link: `/contracts/${contractId}`,
      });
    } catch (err) {
      console.error("Error notifying dispute:", err);
    }

    return data;
  },

  async getMyContractsAsClient(
    clientId: string,
  ): Promise<ContractWithRelations[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("contracts")
      .select(
        `
        *,
        job:job_requests (*),
        craftsman:profiles!craftsman_id (id, full_name, avatar_url, phone)
      `,
      )
      .eq("client_id", clientId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as unknown as ContractWithRelations[];
  },

  async getMyContractsAsCraftsman(
    craftsmanId: string,
  ): Promise<ContractWithRelations[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("contracts")
      .select(
        `
        *,
        job:job_requests (*),
        client:profiles!client_id (id, full_name, avatar_url, phone)
      `,
      )
      .eq("craftsman_id", craftsmanId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as unknown as ContractWithRelations[];
  },
};
