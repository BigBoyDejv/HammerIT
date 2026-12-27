import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import {
  BellIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  HandymanIcon,
  HomeIcon,
  LogOutIcon,
  MajstrujMark,
  MapPinIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
  TrendingUpIcon,
  UserIcon,
} from "../components/Icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Prehľad",
  description: "Váš pracovný prehľad v platforme Majstruj.",
};

type DashboardItem = {
  id: string;
  title: string;
  category: string | null;
  location: string | null;
  status: string;
  priceLabel: string;
  counterparty?: string | null;
  createdAt: string | null;
};

type SubscriptionSummary = {
  status: "trialing" | "active" | "past_due" | "canceled";
  trial_end: string;
  current_period_end: string;
};

const STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  open: {
    label: "Otvorený",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  active: {
    label: "Prebieha",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  in_progress: {
    label: "Prebieha",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  pending_confirmation: {
    label: "Čaká na potvrdenie",
    className: "bg-amber-50 text-amber-900 border-amber-300",
  },
  disputed: {
    label: "Reklamácia",
    className: "bg-red-50 text-red-800 border-red-200",
  },
  completed: {
    label: "Dokončené",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  cancelled: {
    label: "Zrušené",
    className: "bg-light-surface-container text-light-on-surface-variant border-divider",
  },
};

function formatPriceRange(
  min: number | null | undefined,
  max: number | null | undefined,
): string {
  if (min != null && max != null && min !== max) {
    return `${Math.round(min)} – ${Math.round(max)} €`;
  }
  if (min != null) return `${Math.round(min)} €`;
  if (max != null) return `do ${Math.round(max)} €`;
  return "Dohodou";
}

function formatDateSk(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("sk-SK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getFirstName(fullName: string, email: string): string {
  const clean = fullName.trim();
  if (clean) return clean.split(/\s+/)[0];
  return email.split("@")[0] || "používateľ";
}

function getStatusMeta(status: string) {
  return (
    STATUS_META[status] ?? {
      label: status,
      className:
        "bg-light-surface-container text-light-on-surface-variant border-divider",
    }
  );
}

export default async function DashboardPage() {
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

  const [profileRes, unreadNotifRes] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, email, role, avatar_url, phone, bio, is_verified, verification_status",
      )
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("read", false),
  ]);

  const metadataRole =
    user?.user_metadata?.role === "craftsman" ? "craftsman" : "client";
  const profileRow = profileRes.data;
  const role: "client" | "craftsman" = profileRow?.role ?? metadataRole;
  const fullName =
    profileRow?.full_name ||
    (typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "") ||
    user?.email?.split("@")[0] ||
    "Používateľ";
  const email = profileRow?.email || user?.email || "";
  const isVerified = Boolean(profileRow?.is_verified);
  const unreadNotifications = unreadNotifRes.count ?? 0;

  let stats: { label: string; value: number; icon: "briefcase" | "check" | "trend" }[] = [];
  let primaryItems: DashboardItem[] = [];
  let openMarketplaceItems: DashboardItem[] = [];
  let openMarketplaceCount = 0;
  let subscription: SubscriptionSummary | null = null;

  if (role === "client") {
    const [jobsRes, contractsRes] = await Promise.all([
      supabase
        .from("job_requests")
        .select(
          "id, title, category, location, budget_min, budget_max, status, created_at",
        )
        .eq("client_id", userId)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("contracts")
        .select(
          "id, final_price, status, created_at, job:job_requests(id, title, category, location, budget_min, budget_max, status), craftsman:profiles!craftsman_id(full_name)",
        )
        .eq("client_id", userId)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    const jobs = jobsRes.data ?? [];
    const contracts = contractsRes.data ?? [];

    const openJobs = jobs.filter((job) => job.status === "open");
    const activeContracts = contracts.filter(
      (contract) =>
        contract.status === "active" ||
        contract.status === "pending_confirmation" ||
        contract.status === "disputed",
    );
    const completedContracts = contracts.filter(
      (contract) => contract.status === "completed",
    );

    stats = [
      {
        label: "Aktuálne dopyty",
        value: openJobs.length + activeContracts.length,
        icon: "briefcase",
      },
      {
        label: "Dokončené zákazky",
        value: completedContracts.length,
        icon: "check",
      },
      {
        label: "Celkom zadaných",
        value: jobs.length,
        icon: "trend",
      },
    ];

    const contractItems: DashboardItem[] = contracts.map((contract) => {
      const job = Array.isArray(contract.job) ? contract.job[0] : contract.job;
      const craftsman = Array.isArray(contract.craftsman)
        ? contract.craftsman[0]
        : contract.craftsman;

      return {
        id: `contract-${contract.id}`,
        title: job?.title || "Aktívna zákazka",
        category: job?.category ?? null,
        location: job?.location ?? null,
        status: contract.status,
        priceLabel: `${Math.round(contract.final_price)} €`,
        counterparty: craftsman?.full_name ?? null,
        createdAt: contract.created_at,
      };
    });

    const jobItems: DashboardItem[] = openJobs.map((job) => ({
      id: `job-${job.id}`,
      title: job.title,
      category: job.category,
      location: job.location,
      status: job.status,
      priceLabel: formatPriceRange(job.budget_min, job.budget_max),
      createdAt: job.created_at,
    }));

    primaryItems = [...contractItems, ...jobItems]
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 6);
  } else {
    const [
      contractsRes,
      pendingOffersRes,
      openJobsRes,
      openJobsCountRes,
      subscriptionRes,
    ] = await Promise.all([
      supabase
        .from("contracts")
        .select(
          "id, final_price, status, created_at, job:job_requests(id, title, category, location, budget_min, budget_max, status), client:profiles!client_id(full_name)",
        )
        .eq("craftsman_id", userId)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("job_offers")
        .select("id", { count: "exact", head: true })
        .eq("craftsman_id", userId)
        .eq("status", "pending"),
      supabase
        .from("job_requests")
        .select(
          "id, title, category, location, budget_min, budget_max, status, created_at",
        )
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("job_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
      supabase
        .from("subscriptions")
        .select("status, trial_end, current_period_end")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    const contracts = contractsRes.data ?? [];
    const activeContracts = contracts.filter(
      (contract) =>
        contract.status === "active" ||
        contract.status === "pending_confirmation" ||
        contract.status === "disputed",
    );
    const completedContracts = contracts.filter(
      (contract) => contract.status === "completed",
    );
    const pendingOffersCount = pendingOffersRes.count ?? 0;
    openMarketplaceCount = openJobsCountRes.count ?? (openJobsRes.data?.length ?? 0);
    subscription = subscriptionRes.data ?? null;

    stats = [
      {
        label: "Aktívne zákazky",
        value: activeContracts.length,
        icon: "briefcase",
      },
      {
        label: "Čakajúce ponuky",
        value: pendingOffersCount,
        icon: "trend",
      },
      {
        label: "Dokončené práce",
        value: completedContracts.length,
        icon: "check",
      },
    ];

    primaryItems = activeContracts.slice(0, 4).map((contract) => {
      const job = Array.isArray(contract.job) ? contract.job[0] : contract.job;
      const client = Array.isArray(contract.client)
        ? contract.client[0]
        : contract.client;

      return {
        id: `contract-${contract.id}`,
        title: job?.title || "Pridelená zákazka",
        category: job?.category ?? null,
        location: job?.location ?? null,
        status: contract.status,
        priceLabel: `${Math.round(contract.final_price)} €`,
        counterparty: client?.full_name ?? null,
        createdAt: contract.created_at,
      };
    });

    openMarketplaceItems = (openJobsRes.data ?? []).map((job) => ({
      id: `open-${job.id}`,
      title: job.title,
      category: job.category,
      location: job.location,
      status: job.status,
      priceLabel: formatPriceRange(job.budget_min, job.budget_max),
      createdAt: job.created_at,
    }));
  }

  const firstName = getFirstName(fullName, email);
  const roleLabel = role === "craftsman" ? "Remeselník" : "Zákazník";
  const initials = getInitials(fullName);

  const subscriptionBadgeText = (() => {
    if (role !== "craftsman" || !subscription) return null;
    if (subscription.status === "active") {
      return `Aktívne členstvo do ${formatDateSk(subscription.current_period_end)}`;
    }
    if (subscription.status === "trialing") {
      return `14-dňová skúšobná verzia do ${formatDateSk(subscription.trial_end)}`;
    }
    if (subscription.status === "past_due") {
      return "Predplatné vyžaduje úhradu";
    }
    return "Predplatné zrušené";
  })();

  const upcomingModules =
    role === "craftsman"
      ? [
          {
            title: "Dopyty a mapa zákaziek",
            description: "Filtrovanie podľa remesla, lokality a odosielanie ponúk.",
            icon: "briefcase" as const,
          },
          {
            title: "Správy s klientmi",
            description: "Realtime chat k dopytom a aktívnym zákazkám.",
            icon: "message" as const,
          },
          {
            title: "Profil a verifikácia",
            description: "Špecializácie, hodinová sadzba a overenie účtu.",
            icon: "user" as const,
          },
          {
            title: "Predplatné",
            description: "Správa skúšobnej verzie a fakturácie pre remeselníkov.",
            icon: "shield" as const,
          },
        ]
      : [
          {
            title: "Nový dopyt a ponuky",
            description: "Zadáte požiadavku a porovnáte ponuky overených majstrov.",
            icon: "briefcase" as const,
          },
          {
            title: "Správy s majstrami",
            description: "Priama komunikácia k detailom a termínom realizácie.",
            icon: "message" as const,
          },
          {
            title: "Profil a hodnotenia",
            description: "Kontaktné údaje, história zákaziek a recenzie.",
            icon: "user" as const,
          },
        ];

  return (
    <div className="min-h-dvh w-full bg-light-surface-container flex flex-col">
      {/* Sticky Dark Top Bar */}
      <nav
        aria-label="Hlavná navigácia účtu"
        className="sticky top-0 z-30 bg-carbon-steel/95 backdrop-blur border-b border-dark-outline"
      >
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber shrink-0"
            >
              <span className="w-8 h-8 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center">
                <MajstrujMark className="w-5 h-5" />
              </span>
              <span className="font-display text-[18px] leading-[24px] font-bold text-light-surface tracking-[-0.015em]">
                Majstruj<span className="text-craft-amber">.</span>
              </span>
            </Link>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-charcoal border border-dark-outline text-[12px] font-medium text-dark-on-surface shrink-0">
              {role === "craftsman" ? (
                <HandymanIcon className="w-3.5 h-3.5 text-craft-amber" />
              ) : (
                <HomeIcon className="w-3.5 h-3.5 text-craft-amber" />
              )}
              <span>{roleLabel}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              title="Upozornenia"
              aria-label={`Neprečítané upozornenia: ${unreadNotifications}`}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-charcoal border border-dark-outline text-dark-on-surface-variant"
            >
              <BellIcon className="w-[18px] h-[18px]" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-craft-amber text-on-craft-amber text-[11px] font-semibold flex items-center justify-center leading-none">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2.5 pl-1">
              <div className="w-8 h-8 rounded-full bg-warm-bronze/30 border border-craft-amber/40 text-craft-amber text-[12px] font-semibold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <span className="text-[13px] font-medium text-light-surface max-w-[150px] truncate">
                {fullName}
              </span>
            </div>

            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[8px] bg-charcoal border border-dark-outline text-[13px] font-medium text-light-surface hover:border-craft-amber hover:text-craft-amber transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber"
              >
                <LogOutIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Odhlásiť sa</span>
              </button>
            </form>
          </div>
        </div>
      </nav>

      {/* Dark Architectural Hero Band */}
      <header className="relative bg-carbon-steel overflow-hidden">
        <div
          aria-hidden="true"
          className="hi-blueprint-grid absolute inset-0 z-0 opacity-30 pointer-events-none"
        />
        <svg
          className="absolute top-0 right-0 w-[220px] h-[200px] md:w-[380px] md:h-[260px] z-[1] pointer-events-none select-none"
          viewBox="0 0 260 220"
          fill="none"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <polygon
            points="92,0 260,0 260,164 196,220 92,116"
            className="text-charcoal"
            fill="currentColor"
          />
          <polygon
            points="152,0 260,0 260,118 196,182 152,138"
            className="text-warm-bronze"
            fill="currentColor"
          />
          <polygon
            points="206,0 260,0 260,68 228,100 206,78"
            className="text-craft-amber"
            fill="currentColor"
          />
        </svg>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-12 md:pt-10 md:pb-14 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex sm:hidden items-center gap-1.5 px-2.5 py-1 rounded-full bg-charcoal border border-dark-outline text-[12px] font-medium text-light-surface">
              {role === "craftsman" ? (
                <HandymanIcon className="w-3.5 h-3.5 text-craft-amber" />
              ) : (
                <HomeIcon className="w-3.5 h-3.5 text-craft-amber" />
              )}
              <span>{roleLabel}</span>
            </span>

            {subscriptionBadgeText && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warm-bronze/30 border border-craft-amber/40 text-[12px] font-medium text-amber-200">
                <ShieldCheckIcon className="w-3.5 h-3.5 text-craft-amber" />
                <span>{subscriptionBadgeText}</span>
              </span>
            )}
          </div>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="flex flex-col gap-1.5 max-w-2xl">
              <h1 className="font-display text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] tracking-[-0.025em] font-bold text-light-surface text-balance">
                Vitajte späť, {firstName}
              </h1>
              <p className="text-[15px] leading-[22px] text-dark-on-surface-variant text-pretty">
                {role === "craftsman"
                  ? `Prehľad vašich zákaziek, ponúk a aktuálnych dopytov (${openMarketplaceCount} otvorených v sieti).`
                  : "Sledujte svoje zadané požiadavky, prebiehajúce zákazky a stav účtu na jednom mieste."}
              </p>
            </div>

            <div className="flex items-center gap-2 text-[13px] text-dark-on-surface-variant">
              <span
                className={
                  isVerified
                    ? "w-2 h-2 rounded-full bg-emerald-400"
                    : "w-2 h-2 rounded-full bg-craft-amber"
                }
              />
              <span>
                {isVerified ? "Overený účet" : "Účet pripravený"}
              </span>
            </div>
          </div>
        </div>

        {/* 28px diagonal cut transition */}
        <div className="relative z-10 w-full leading-none" aria-hidden="true">
          <svg
            className="w-full h-7 block text-light-surface-container"
            viewBox="0 0 1200 28"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <polygon points="0,28 1200,0 1200,28" fill="currentColor" />
          </svg>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6 md:gap-8">
        {/* 3 KPI Stat Cards */}
        <section
          aria-label="Štatistiky účtu"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-[12px] bg-light-surface border border-divider p-5 flex items-center justify-between gap-4"
            >
              <div className="flex flex-col gap-1">
                <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
                  {stat.label}
                </span>
                <span className="font-display text-[32px] leading-[36px] font-bold text-light-on-surface tracking-[-0.02em]">
                  {stat.value}
                </span>
              </div>
              <div className="w-11 h-11 rounded-[8px] bg-light-surface-container border border-divider flex items-center justify-center text-craft-amber shrink-0">
                {stat.icon === "briefcase" && <BriefcaseIcon />}
                {stat.icon === "check" && <CheckCircleIcon />}
                {stat.icon === "trend" && <TrendingUpIcon />}
              </div>
            </div>
          ))}
        </section>

        {/* 2-Column Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left 2 cols: Real Supabase Data */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
              <div className="px-5 py-4 border-b border-divider flex items-center justify-between gap-3">
                <h2 className="font-display text-[18px] leading-[24px] font-bold text-light-on-surface">
                  {role === "client"
                    ? "Moje dopyty a zákazky"
                    : "Moje aktívne zákazky"}
                </h2>
                <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-light-surface-container border border-divider text-light-on-surface-variant">
                  {primaryItems.length} položiek
                </span>
              </div>

              {primaryItems.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-[10px] bg-light-surface-container border border-divider flex items-center justify-center text-light-on-surface-variant">
                    <BriefcaseIcon />
                  </div>
                  <div className="flex flex-col gap-1 max-w-md">
                    <p className="text-[15px] font-semibold text-light-on-surface">
                      {role === "client"
                        ? "Zatiaľ nemáte žiadne zadané požiadavky"
                        : "Momentálne nemáte žiadne aktívne zákazky"}
                    </p>
                    <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
                      {role === "client"
                        ? "Formulár na vytvorenie dopytu a správu ponúk prenášame v ďalšom kroku (Krok B)."
                        : "Nižšie vidíte aktuálne otvorené dopyty zo siete Majstruj. Odosielanie ponúk pribudne v Kroku B."}
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-divider">
                  {primaryItems.map((item) => {
                    const statusMeta = getStatusMeta(item.status);
                    return (
                      <li
                        key={item.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-light-surface-container-low transition-colors duration-150"
                      >
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[15px] leading-[21px] font-semibold text-light-on-surface">
                              {item.title}
                            </h3>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusMeta.className}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-light-on-surface-variant">
                            {item.category && <span>{item.category}</span>}
                            {item.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPinIcon className="w-3.5 h-3.5 text-craft-amber" />
                                <span>{item.location}</span>
                              </span>
                            )}
                            {item.counterparty && (
                              <span>
                                {role === "client" ? "Majster" : "Klient"}:{" "}
                                {item.counterparty}
                              </span>
                            )}
                            {item.createdAt && (
                              <span>{formatDateSk(item.createdAt)}</span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <span className="inline-flex items-center px-3 py-1 rounded-[8px] bg-light-surface-container border border-divider text-[14px] font-semibold text-light-on-surface">
                            {item.priceLabel}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Craftsman Marketplace Preview */}
            {role === "craftsman" && (
              <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
                <div className="px-5 py-4 border-b border-divider flex items-center justify-between gap-3">
                  <h2 className="font-display text-[18px] leading-[24px] font-bold text-light-on-surface">
                    Najnovšie otvorené dopyty v sieti
                  </h2>
                  <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900">
                    {openMarketplaceCount} otvorených
                  </span>
                </div>

                {openMarketplaceItems.length === 0 ? (
                  <div className="p-6 text-center text-[13px] text-light-on-surface-variant">
                    Momentálne nie sú v sieti žiadne otvorené dopyty.
                  </div>
                ) : (
                  <ul className="divide-y divide-divider">
                    {openMarketplaceItems.map((job) => (
                      <li
                        key={job.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-light-surface-container-low transition-colors duration-150"
                      >
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <h3 className="text-[15px] leading-[21px] font-semibold text-light-on-surface">
                            {job.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-light-on-surface-variant">
                            {job.category && <span>{job.category}</span>}
                            {job.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPinIcon className="w-3.5 h-3.5 text-craft-amber" />
                                <span>{job.location}</span>
                              </span>
                            )}
                            {job.createdAt && (
                              <span>{formatDateSk(job.createdAt)}</span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <span className="inline-flex items-center px-3 py-1 rounded-[8px] bg-light-surface-container border border-divider text-[14px] font-semibold text-light-on-surface">
                            {job.priceLabel}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          {/* Right Col: Profile Summary & Upcoming Krok B Modules */}
          <aside className="flex flex-col gap-6">
            <section className="rounded-[12px] bg-light-surface border border-divider p-5 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-carbon-steel text-craft-amber font-display text-[16px] font-bold flex items-center justify-center shrink-0 border border-dark-outline">
                  {initials}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[16px] leading-[22px] font-bold text-light-on-surface truncate">
                    {fullName}
                  </h2>
                  <p className="text-[13px] text-light-on-surface-variant truncate">
                    {email}
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-divider border-t border-divider text-[13px]">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-light-on-surface-variant">Typ účtu</dt>
                  <dd className="font-medium text-light-on-surface">
                    {roleLabel}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-light-on-surface-variant">Overenie</dt>
                  <dd className="font-medium text-light-on-surface">
                    {isVerified ? "Overený" : "Čaká na overenie"}
                  </dd>
                </div>
                {role === "craftsman" && subscription && (
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-light-on-surface-variant">Členstvo</dt>
                    <dd className="font-medium text-light-on-surface">
                      {subscription.status === "active"
                        ? "Aktívne"
                        : subscription.status === "trialing"
                          ? "Skúšobné (14 dní)"
                          : subscription.status === "past_due"
                            ? "Po splatnosti"
                            : "Zrušené"}
                    </dd>
                  </div>
                )}
              </dl>

              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-light-surface-container border border-divider text-[13px] font-semibold text-light-on-surface hover:border-light-outline-strong transition-colors duration-150 cursor-pointer"
                >
                  <LogOutIcon className="w-4 h-4" />
                  <span>Odhlásiť sa z účtu</span>
                </button>
              </form>
            </section>

            <section className="rounded-[12px] bg-light-surface border border-divider p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[16px] leading-[22px] font-bold text-light-on-surface">
                  Moduly účtu
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-light-surface-container border border-divider text-light-on-surface-variant">
                  Krok B
                </span>
              </div>

              <ul className="flex flex-col gap-3">
                {upcomingModules.map((mod) => (
                  <li
                    key={mod.title}
                    className="p-3.5 rounded-[10px] bg-light-surface-container-low border border-divider flex items-start gap-3"
                  >
                    <span className="w-9 h-9 rounded-[8px] bg-light-surface border border-divider flex items-center justify-center text-craft-amber shrink-0">
                      {mod.icon === "briefcase" && (
                        <BriefcaseIcon className="w-4 h-4" />
                      )}
                      {mod.icon === "message" && (
                        <MessageSquareIcon className="w-4 h-4" />
                      )}
                      {mod.icon === "user" && <UserIcon className="w-4 h-4" />}
                      {mod.icon === "shield" && (
                        <ShieldCheckIcon className="w-4 h-4" />
                      )}
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-[13px] font-semibold text-light-on-surface">
                        {mod.title}
                      </span>
                      <span className="text-[12px] leading-[17px] text-light-on-surface-variant">
                        {mod.description}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-divider bg-light-surface">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-light-on-surface-variant">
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
    </div>
  );
}
