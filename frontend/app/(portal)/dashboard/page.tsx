import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  formatDateSk,
  formatPriceRange,
  getFirstName,
  getInitials,
  getStatusMeta,
  unwrapOne,
} from "@/lib/constants";
import { createClient } from "@/utils/supabase/server";
import {
  BriefcaseIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  CreditCardIcon,
  HandymanIcon,
  HomeIcon,
  MapIcon,
  MapPinIcon,
  MessageSquareIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  TrendingUpIcon,
  UserIcon,
} from "../../components/Icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Prehľad",
  description: "Váš pracovný prehľad v platforme Majstruj.",
};

type DashboardItem = {
  id: string;
  href: string;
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

  const profileRes = await supabase
    .from("profiles")
    .select("id, full_name, email, role, is_verified")
    .eq("id", userId)
    .maybeSingle();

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

  let stats: {
    label: string;
    value: number;
    icon: "briefcase" | "check" | "trend";
  }[] = [];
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
          "id, final_price, status, created_at, job:job_requests(id, title, category, location, status), craftsman:profiles!craftsman_id(full_name)",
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
      const job = unwrapOne(
        contract.job as
          | { title: string; category: string; location: string }
          | { title: string; category: string; location: string }[]
          | null,
      );
      const craftsman = unwrapOne(
        contract.craftsman as
          | { full_name: string }
          | { full_name: string }[]
          | null,
      );

      return {
        id: `contract-${contract.id}`,
        href: `/contracts/${contract.id}`,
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
      href: `/jobs/${job.id}`,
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
          "id, final_price, status, created_at, job:job_requests(id, title, category, location, status), client:profiles!client_id(full_name)",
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
    openMarketplaceCount =
      openJobsCountRes.count ?? openJobsRes.data?.length ?? 0;
    subscription = subscriptionRes.data ?? null;

    stats = [
      {
        label: "Aktívne zákazky",
        value: activeContracts.length,
        icon: "briefcase",
      },
      {
        label: "Čakajúce ponuky",
        value: pendingOffersRes.count ?? 0,
        icon: "trend",
      },
      {
        label: "Dokončené práce",
        value: completedContracts.length,
        icon: "check",
      },
    ];

    primaryItems = activeContracts.slice(0, 4).map((contract) => {
      const job = unwrapOne(
        contract.job as
          | { title: string; category: string; location: string }
          | { title: string; category: string; location: string }[]
          | null,
      );
      const client = unwrapOne(
        contract.client as
          | { full_name: string }
          | { full_name: string }[]
          | null,
      );

      return {
        id: `contract-${contract.id}`,
        href: `/contracts/${contract.id}`,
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
      href: `/jobs/${job.id}`,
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

  const quickActions =
    role === "craftsman"
      ? [
          {
            href: "/jobs",
            title: "Prehliadať dopyty",
            description: "Otvorené požiadavky klientov na cenovú ponuku.",
            icon: SearchIcon,
          },
          {
            href: "/map",
            title: "Mapa dopytov",
            description: "Zobrazenie zákaziek vo vašom okolí.",
            icon: MapIcon,
          },
          {
            href: "/my-offers",
            title: "Moje ponuky",
            description: "Prehľad odoslaných a prijatých ponúk.",
            icon: BriefcaseIcon,
          },
          {
            href: "/messages",
            title: "Správy",
            description: "Realtime komunikácia s klientmi.",
            icon: MessageSquareIcon,
          },
          {
            href: "/billing",
            title: "Predplatné",
            description: "Správa Majstruj Premium a trialu.",
            icon: CreditCardIcon,
          },
        ]
      : [
          {
            href: "/jobs/new",
            title: "Pridať nový dopyt",
            description: "Popíšte prácu za menej než dve minúty.",
            icon: PlusIcon,
          },
          {
            href: "/my-requests",
            title: "Moje aktivity",
            description: "Otvorené dopyty, zmluvy a dokončené práce.",
            icon: BriefcaseIcon,
          },
          {
            href: "/craftsmen",
            title: "Nájsť majstra",
            description: "Katalóg overených remeselníkov a recenzií.",
            icon: ShieldCheckIcon,
          },
          {
            href: "/messages",
            title: "Správy",
            description: "Priama komunikácia s remeselníkmi.",
            icon: MessageSquareIcon,
          },
          {
            href: "/profile",
            title: "Môj profil",
            description: "Kontaktné údaje, bezpečnosť a avatar.",
            icon: UserIcon,
          },
        ];

  return (
    <div className="flex-1 flex flex-col">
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

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-7 pb-10 md:pt-9 md:pb-12 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-charcoal border border-dark-outline text-[12px] font-medium text-light-surface">
              {role === "craftsman" ? (
                <HandymanIcon className="w-3.5 h-3.5 text-craft-amber" />
              ) : (
                <HomeIcon className="w-3.5 h-3.5 text-craft-amber" />
              )}
              <span>{roleLabel}</span>
            </span>

            {subscriptionBadgeText && (
              <Link
                href="/billing"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warm-bronze/35 border border-craft-amber/40 text-[12px] font-medium text-amber-200 hover:bg-warm-bronze/50 transition-colors"
              >
                <ShieldCheckIcon className="w-3.5 h-3.5 text-craft-amber" />
                <span>{subscriptionBadgeText}</span>
              </Link>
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
                  : "Sledujte svoje zadané požiadavky, prebiehajúce zákazky a ponuky majstrov na jednom mieste."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {role === "client" ? (
                <Link
                  href="/jobs/new"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 transition-opacity"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Pridať dopyt</span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/jobs"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 transition-opacity"
                  >
                    <SearchIcon className="w-4 h-4" />
                    <span>Prehliadať dopyty</span>
                  </Link>
                  <Link
                    href="/map"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[8px] bg-charcoal border border-dark-outline text-light-surface text-[14px] font-semibold hover:border-craft-amber transition-colors"
                  >
                    <MapIcon className="w-4 h-4" />
                    <span>Mapa</span>
                  </Link>
                </>
              )}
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
          {/* Left 2 cols */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
              <div className="px-5 py-4 border-b border-divider flex items-center justify-between gap-3">
                <h2 className="font-display text-[18px] leading-[24px] font-bold text-light-on-surface">
                  {role === "client"
                    ? "Moje dopyty a zákazky"
                    : "Moje aktívne zákazky"}
                </h2>
                <Link
                  href="/my-requests"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-craft-amber hover:text-warm-bronze transition-colors"
                >
                  <span>Zobraziť všetko</span>
                  <ChevronRightIcon className="w-4 h-4" />
                </Link>
              </div>

              {primaryItems.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center gap-4">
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
                        ? "Pridajte svoju prvú požiadavku a dostanete cenové ponuky od overených remeselníkov."
                        : "Prehliadajte otvorené dopyty zo siete Majstruj a pošlite svoju prvú ponuku."}
                    </p>
                  </div>
                  <Link
                    href={role === "client" ? "/jobs/new" : "/jobs"}
                    className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold hover:opacity-95 transition-opacity"
                  >
                    {role === "client" ? (
                      <>
                        <PlusIcon className="w-4 h-4" />
                        <span>Pridať prvý dopyt</span>
                      </>
                    ) : (
                      <>
                        <SearchIcon className="w-4 h-4" />
                        <span>Prehliadať dopyty</span>
                      </>
                    )}
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-divider">
                  {primaryItems.map((item) => {
                    const statusMeta = getStatusMeta(item.status);
                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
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

                          <div className="shrink-0 flex items-center gap-2">
                            <span className="inline-flex items-center px-3 py-1 rounded-[8px] bg-light-surface-container border border-divider text-[14px] font-semibold text-light-on-surface">
                              {item.priceLabel}
                            </span>
                            <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant hidden sm:block" />
                          </div>
                        </Link>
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
                  <Link
                    href="/jobs"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-craft-amber hover:text-warm-bronze transition-colors"
                  >
                    <span>Všetky ({openMarketplaceCount})</span>
                    <ChevronRightIcon className="w-4 h-4" />
                  </Link>
                </div>

                {openMarketplaceItems.length === 0 ? (
                  <div className="p-6 text-center text-[13px] text-light-on-surface-variant">
                    Momentálne nie sú v sieti žiadne otvorené dopyty.
                  </div>
                ) : (
                  <ul className="divide-y divide-divider">
                    {openMarketplaceItems.map((job) => (
                      <li key={job.id}>
                        <Link
                          href={job.href}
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

                          <div className="shrink-0 flex items-center gap-2">
                            <span className="inline-flex items-center px-3 py-1 rounded-[8px] bg-light-surface-container border border-divider text-[14px] font-semibold text-light-on-surface">
                              {job.priceLabel}
                            </span>
                            <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant hidden sm:block" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>

          {/* Right Col: Profile Summary & Quick Actions */}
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
              </dl>

              <Link
                href="/profile"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-light-surface-container border border-divider text-[13px] font-semibold text-light-on-surface hover:border-light-outline-strong transition-colors duration-150"
              >
                <UserIcon className="w-4 h-4" />
                <span>Upraviť profil</span>
              </Link>
            </section>

            <section className="rounded-[12px] bg-light-surface border border-divider p-5 flex flex-col gap-4">
              <h2 className="font-display text-[16px] leading-[22px] font-bold text-light-on-surface">
                Rýchle akcie
              </h2>

              <ul className="flex flex-col gap-2.5">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <li key={action.href}>
                      <Link
                        href={action.href}
                        className="p-3 rounded-[10px] bg-light-surface-container-low border border-divider hover:border-craft-amber hover:bg-light-surface flex items-start gap-3 transition-colors"
                      >
                        <span className="w-9 h-9 rounded-[8px] bg-light-surface border border-divider flex items-center justify-center text-craft-amber shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                          <span className="text-[13px] font-semibold text-light-on-surface">
                            {action.title}
                          </span>
                          <span className="text-[12px] leading-[16px] text-light-on-surface-variant">
                            {action.description}
                          </span>
                        </div>
                        <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant self-center shrink-0" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
