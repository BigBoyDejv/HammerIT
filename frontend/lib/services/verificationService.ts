import { createClient } from "@/utils/supabase/client";
import type { Database } from "@/lib/database.types";

export type VerificationDoc =
  Database["public"]["Tables"]["verification_documents"]["Row"];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export const verificationService = {
  async submitVerification(
    userId: string,
    file: File,
  ): Promise<VerificationDoc> {
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error(
        "Nepodporovaný formát súboru. Povolené: JPG, PNG, WebP, PDF.",
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Súbor je príliš veľký. Maximum je 5 MB.");
    }

    const supabase = createClient();
    const ext = file.name.split(".").pop() || "bin";
    const fileName = `${userId}/${Date.now()}.${ext}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("verification-documents")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      throw new Error("Nepodarilo sa nahrať dokument. Skúste znova.");
    }

    const { data, error } = await supabase
      .from("verification_documents")
      .insert({
        user_id: userId,
        document_url: uploadData.path,
        document_type: "id_card",
        status: "pending",
      })
      .select()
      .single();

    if (error) throw error;

    await supabase
      .from("profiles")
      .update({ verification_status: "pending" })
      .eq("id", userId);

    return data;
  },

  async getVerificationStatus(
    userId: string,
  ): Promise<VerificationDoc | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("verification_documents")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data;
  },
};
