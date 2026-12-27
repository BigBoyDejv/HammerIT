"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import { getInitials } from "@/lib/constants";
import type { Database } from "@/lib/database.types";
import { messageService } from "@/lib/services/messageService";
import { notificationService } from "@/lib/services/notificationService";
import {
  subscriptionService,
  type Subscription,
} from "@/lib/services/subscriptionService";
import { createClient } from "@/utils/supabase/client";
import {
  BellIcon,
  BriefcaseIcon,
  ClipboardListIcon,
  HomeIcon,
  LogOutIcon,
  MajstrujMark,
  MessageSquareIcon,
  UserIcon,
} from "./Icons";

export type PortalProfile = Database["public"]["Tables"]["profiles"]["Row"];

type PortalContextValue = {
  userId: string;
  profile: PortalProfile;
  subscription: Subscription | null;
  unreadNotifications: number;
  unreadMessages: number;
  refreshProfile: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  refreshUnreadCounts: () => Promise<void>;
};

const PortalContext = createContext<PortalContextValue | undefined>(undefined);

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error("usePortal must be used within PortalShell");
  }
  return ctx;
}

type PortalShellProps = {
  userId: string;
  initialProfile: PortalProfile;
  initialSubscription: Subscription | null;
  initialUnreadNotifications: number;
  initialUnreadMessages: number;
  children: ReactNode;
};

export default function PortalShell({
  userId,
  initialProfile,
  initialSubscription,
  initialUnreadNotifications,
  initialUnreadMessages,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [profile, setProfile] = useState<PortalProfile>(initialProfile);
  const [subscription, setSubscription] = useState<Subscription | null>(
    initialSubscription,
  );
  const [unreadNotifications, setUnreadNotifications] = useState(
    initialUnreadNotifications,
  );
  const [unreadMessages, setUnreadMessages] = useState(initialUnreadMessages);

  const refreshProfile = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (data) setProfile(data);
  }, [userId]);

  const refreshSubscription = useCallback(async () => {
    const sub = await subscriptionService.getSubscription(userId);
    setSubscription(sub);
  }, [userId]);

  const refreshUnreadCounts = useCallback(async () => {
    const [notifCount, msgCount] = await Promise.all([
      notificationService.getUnreadCount(userId).catch(() => 0),
      messageService.getUnreadCount(userId).catch(() => 0),
    ]);
    setUnreadNotifications(notifCount);
    setUnreadMessages(msgCount);
  }, [userId]);

  // Realtime badges for notifications and messages
  useEffect(() => {
    const supabase = createClient();
    const notifChannel = supabase
      .channel(`portal-notifs:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          setUnreadNotifications((prev) => prev + 1);
        },
      )
      .subscribe();

    const msgChannel = supabase
      .channel(`portal-msgs:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        () => {
          void refreshUnreadCounts();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(notifChannel);
      void supabase.removeChannel(msgChannel);
    };
  }, [userId, refreshUnreadCounts]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const desktopLinks = [
    { href: "/dashboard", label: "Prehľad" },
    { href: "/jobs", label: "Dopyty" },
    { href: "/my-requests", label: "Aktivity" },
    { href: "/craftsmen", label: "Majstri" },
    { href: "/map", label: "Mapa" },
    { href: "/messages", label: "Správy", badge: unreadMessages },
    ...(profile.role === "craftsman"
      ? [{ href: "/billing", label: "Predplatné" }]
      : []),
  ];

  const mobileTabs = [
    { href: "/dashboard", label: "Prehľad", icon: HomeIcon },
    { href: "/jobs", label: "Dopyty", icon: BriefcaseIcon },
    { href: "/my-requests", label: "Aktivity", icon: ClipboardListIcon },
    {
      href: "/messages",
      label: "Správy",
      icon: MessageSquareIcon,
      badge: unreadMessages,
    },
    { href: "/profile", label: "Profil", icon: UserIcon },
  ];

  const initials = getInitials(profile.full_name);

  return (
    <PortalContext.Provider
      value={{
        userId,
        profile,
        subscription,
        unreadNotifications,
        unreadMessages,
        refreshProfile,
        refreshSubscription,
        refreshUnreadCounts,
      }}
    >
      <div className="min-h-dvh w-full bg-light-surface-container flex flex-col">
        {/* Sticky Dark Top Bar */}
        <nav
          aria-label="Hlavná navigácia účtu"
          className="sticky top-0 z-40 bg-carbon-steel/95 backdrop-blur border-b border-dark-outline"
        >
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-5 min-w-0">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber shrink-0"
              >
                <span className="w-8 h-8 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center">
                  <MajstrujMark className="w-5 h-5" />
                </span>
                <span className="font-display text-[18px] leading-[24px] font-bold text-light-surface tracking-[-0.015em]">
                  Majstruj<span className="text-craft-amber">.</span>
                </span>
              </Link>

              <div className="hidden lg:flex items-center gap-1">
                {desktopLinks.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[13px] font-medium transition-colors duration-150 whitespace-nowrap",
                        active
                          ? "bg-charcoal text-craft-amber border border-dark-outline"
                          : "text-dark-on-surface-variant hover:text-light-surface hover:bg-charcoal/60 border border-transparent",
                      )}
                    >
                      <span>{item.label}</span>
                      {typeof item.badge === "number" && item.badge > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-craft-amber text-on-craft-amber text-[11px] font-semibold flex items-center justify-center leading-none">
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/notifications"
                aria-label={`Upozornenia (${unreadNotifications} neprečítaných)`}
                className={cn(
                  "relative inline-flex items-center justify-center w-9 h-9 rounded-[8px] border transition-colors duration-150",
                  isActive("/notifications")
                    ? "bg-charcoal border-craft-amber text-craft-amber"
                    : "bg-charcoal border-dark-outline text-dark-on-surface-variant hover:text-light-surface hover:border-craft-amber/60",
                )}
              >
                <BellIcon className="w-[18px] h-[18px]" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-craft-amber text-on-craft-amber text-[11px] font-semibold flex items-center justify-center leading-none">
                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                  </span>
                )}
              </Link>

              <Link
                href="/profile"
                className={cn(
                  "hidden sm:inline-flex items-center gap-2 h-9 pl-1 pr-3 rounded-[8px] border transition-colors duration-150",
                  isActive("/profile")
                    ? "bg-charcoal border-craft-amber text-light-surface"
                    : "bg-charcoal/70 border-dark-outline text-light-surface hover:border-craft-amber/60",
                )}
              >
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="w-7 h-7 rounded-[6px] object-cover shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-[6px] bg-warm-bronze/35 text-craft-amber text-[11px] font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                )}
                <span className="text-[13px] font-medium max-w-[120px] truncate">
                  {profile.full_name}
                </span>
              </Link>

              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  aria-label="Odhlásiť sa"
                  title="Odhlásiť sa"
                  className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-[8px] bg-charcoal border border-dark-outline text-[13px] font-medium text-light-surface hover:border-craft-amber hover:text-craft-amber transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber"
                >
                  <LogOutIcon className="w-4 h-4" />
                  <span className="hidden md:inline">Odhlásiť sa</span>
                </button>
              </form>
            </div>
          </div>

          {/* Secondary compact nav bar for tablet (md..lg) */}
          <div className="hidden md:flex lg:hidden border-t border-dark-outline/70 px-4 sm:px-6 overflow-x-auto">
            <div className="flex items-center gap-1 py-1.5 max-w-6xl mx-auto w-full">
              {desktopLinks.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[13px] font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-charcoal text-craft-amber border border-dark-outline"
                        : "text-dark-on-surface-variant hover:text-light-surface",
                    )}
                  >
                    <span>{item.label}</span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-craft-amber text-on-craft-amber text-[11px] font-semibold flex items-center justify-center leading-none">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <div className="flex-1 flex flex-col pb-20 md:pb-0">{children}</div>

        {/* Compact Footer */}
        <footer className="hidden md:block border-t border-divider bg-light-surface">
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-5 flex items-center justify-between gap-3 text-[12px] text-light-on-surface-variant">
            <span>© 2026 Majstruj</span>
            <div className="flex items-center gap-5">
              <Link
                href="/podmienky"
                className="hover:text-light-on-surface transition-colors"
              >
                Podmienky používania
              </Link>
              <Link
                href="/ochrana-osobnych-udajov"
                className="hover:text-light-on-surface transition-colors"
              >
                Ochrana osobných údajov
              </Link>
            </div>
          </div>
        </footer>

        {/* Mobile PWA Bottom Navigation */}
        <nav
          aria-label="Mobilná navigácia"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-carbon-steel/95 backdrop-blur border-t border-dark-outline pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-16">
            {mobileTabs.map((tab) => {
              const active = isActive(tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                    active ? "text-craft-amber" : "text-dark-on-surface-variant",
                  )}
                >
                  <span className="relative">
                    <Icon className="w-5 h-5" />
                    {typeof tab.badge === "number" && tab.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-craft-amber text-on-craft-amber text-[10px] font-bold flex items-center justify-center leading-none">
                        {tab.badge > 9 ? "9+" : tab.badge}
                      </span>
                    )}
                  </span>
                  <span className="truncate max-w-full px-1">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </PortalContext.Provider>
  );
}
