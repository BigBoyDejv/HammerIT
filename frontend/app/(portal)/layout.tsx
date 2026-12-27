import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { createClient } from "@/utils/supabase/server";
import PortalShell, { type PortalProfile } from "../components/PortalShell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const [claimsRes, userRes] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.auth.getUser(),
  ]);

  const user = userRes.data.user;
  const userId = claimsRes.data?.claims?.sub ?? user?.id;

  if (!userId) {
    redirect("/prihlasenie");
  }

  const [profileRes, unreadNotifRes, convsRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("read", false),
    supabase
      .from("conversations")
      .select("id")
      .or(`participant_1.eq.${userId},participant_2.eq.${userId}`),
  ]);

  const metadataRole =
    user?.user_metadata?.role === "craftsman" ? "craftsman" : "client";

  const profile: PortalProfile = profileRes.data ?? {
    id: userId,
    role: metadataRole,
    full_name:
      (typeof user?.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : "") ||
      user?.email?.split("@")[0] ||
      "Používateľ",
    email: user?.email ?? null,
    avatar_url: null,
    phone: null,
    bio: null,
    is_verified: false,
    verification_status: "none",
    created_at: null,
    updated_at: null,
  };

  let subscription = null;
  let unreadMessages = 0;

  const convIds = (convsRes.data ?? []).map((c) => c.id);

  const [subRes, msgRes] = await Promise.all([
    profile.role === "craftsman"
      ? supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    convIds.length > 0
      ? supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .in("conversation_id", convIds)
          .neq("sender_id", userId)
          .is("read_at", null)
      : Promise.resolve({ count: 0 }),
  ]);

  subscription = subRes.data ?? null;
  unreadMessages = msgRes.count ?? 0;

  return (
    <PortalShell
      userId={userId}
      initialProfile={profile}
      initialSubscription={subscription}
      initialUnreadNotifications={unreadNotifRes.count ?? 0}
      initialUnreadMessages={unreadMessages}
    >
      {children}
    </PortalShell>
  );
}
