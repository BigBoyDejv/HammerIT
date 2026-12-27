"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import {
  formatDateSk,
  formatPriceRange,
  getStatusMeta,
  unwrapOne,
} from "@/lib/constants";
import { createClient } from "@/utils/supabase/client";
import {
  ChevronRightIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
} from "./Icons";
import { usePortal } from "./PortalShell";

type ActivityJob = {
  id: string;
  title: string;
  category: string;
  location: string;
  budget_min: number | null;
  budget_max: number | null;
  status: string;
  created_at: string | null;
  offerCount: number;
};

type ActivityOffer = {
  id: string;
  job_request_id: string;
  price: number;
  status: string;
  created_at: string | null;
  jobTitle: string;
  jobLocation: string;
  clientName: string;
};

type ActivityContract = {
  id: string;
  final_price: number;
  status: string;
  created_at: string | null;
  jobTitle: string;
  jobCategory: string;
  jobLocation: string;
  counterpartyName: string;
};

export default function ActivityHub({
  initialTab,
}: {
  initialTab?: "open" | "offers" | "in_progress" | "completed";
}) {
  const { userId, profile } = usePortal();
  const isClient = profile.role === "client";
  const defaultTab = initialTab ?? (isClient ? "open" : "offers");
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [jobs, setJobs] = useState<ActivityJob[]>([]);
  const [offers, setOffers] = useState<ActivityOffer[]>([]);
  const [contracts, setContracts] = useState<ActivityContract[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    try {
      if (isClient) {
        const [{ data: jobsData }, { data: contractsData }] = await Promise.all(
          [
            supabase
              .from("job_requests")
              .select("*, job_offers(count)")
              .eq("client_id", userId)
              .order("created_at", { ascending: false }),
            supabase
              .from("contracts")
              .select(
                `
                *,
                job:job_requests(title, category, location),
                craftsman:profiles!contracts_craftsman_id_fkey(full_name)
              `,
              )
              .eq("client_id", userId)
              .order("created_at", { ascending: false }),
          ],
        );

        setJobs(
          (jobsData ?? []).map((row) => {
            const offersRel = row.job_offers as
              | { count: number }[]
              | null
              | undefined;
            return {
              id: row.id,
              title: row.title,
              category: row.category,
              location: row.location,
              budget_min: row.budget_min,
              budget_max: row.budget_max,
              status: row.status,
              created_at: row.created_at,
              offerCount: offersRel?.[0]?.count ?? 0,
            };
          }),
        );

        setContracts(
          (contractsData ?? []).map((row) => {
            const job = unwrapOne(
              row.job as
                | { title: string; category: string; location: string }
                | { title: string; category: string; location: string }[]
                | null,
            );
            const craftsman = unwrapOne(
              row.craftsman as
                | { full_name: string }
                | { full_name: string }[]
                | null,
            );
            return {
              id: row.id,
              final_price: row.final_price,
              status: row.status,
              created_at: row.created_at,
              jobTitle: job?.title ?? "Zákazka",
              jobCategory: job?.category ?? "",
              jobLocation: job?.location ?? "",
              counterpartyName: craftsman?.full_name ?? "Majster",
            };
          }),
        );
      } else {
        const [{ data: offersData }, { data: contractsData }] =
          await Promise.all([
            supabase
              .from("job_offers")
              .select(
                "*, job:job_requests(title, location, client:profiles!job_requests_client_id_fkey(full_name))",
              )
              .eq("craftsman_id", userId)
              .order("created_at", { ascending: false }),
            supabase
              .from("contracts")
              .select(
                `
                *,
                job:job_requests(title, category, location),
                client:profiles!contracts_client_id_fkey(full_name)
              `,
              )
              .eq("craftsman_id", userId)
              .order("created_at", { ascending: false }),
          ]);

        setOffers(
          (offersData ?? []).map((row) => {
            const job = unwrapOne(
              row.job as
                | {
                    title: string;
                    location: string;
                    client?: { full_name: string } | { full_name: string }[] | null;
                  }
                | {
                    title: string;
                    location: string;
                    client?: { full_name: string } | { full_name: string }[] | null;
                  }[]
                | null,
            );
            const client = unwrapOne(job?.client);
            return {
              id: row.id,
              job_request_id: row.job_request_id,
              price: row.price,
              status: row.status,
              created_at: row.created_at,
              jobTitle: job?.title ?? "Dopyt",
              jobLocation: job?.location ?? "",
              clientName: client?.full_name ?? "Klient",
            };
          }),
        );

        setContracts(
          (contractsData ?? []).map((row) => {
            const job = unwrapOne(
              row.job as
                | { title: string; category: string; location: string }
                | { title: string; category: string; location: string }[]
                | null,
            );
            const client = unwrapOne(
              row.client as
                | { full_name: string }
                | { full_name: string }[]
                | null,
            );
            return {
              id: row.id,
              final_price: row.final_price,
              status: row.status,
              created_at: row.created_at,
              jobTitle: job?.title ?? "Zákazka",
              jobCategory: job?.category ?? "",
              jobLocation: job?.location ?? "",
              counterpartyName: client?.full_name ?? "Klient",
            };
          }),
        );
      }
    } catch (err) {
      console.error("Failed loading activity:", err);
    } finally {
      setLoading(false);
    }
  }, [isClient, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openJobs = jobs.filter((j) => j.status === "open");
  const activeContracts = contracts.filter(
    (c) =>
      c.status === "active" ||
      c.status === "pending_confirmation" ||
      c.status === "disputed",
  );
  const completedContracts = contracts.filter((c) => c.status === "completed");

  const tabs = isClient
    ? [
        { id: "open", label: "Otvorené dopyty", count: openJobs.length },
        {
          id: "in_progress",
          label: "Prebiehajúce",
          count: activeContracts.length,
        },
        { id: "completed", label: "Dokončené", count: completedContracts.length },
      ]
    : [
        {
          id: "offers",
          label: "Moje ponuky",
          count: offers.length,
        },
        {
          id: "in_progress",
          label: "Aktívne zákazky",
          count: activeContracts.length,
        },
        { id: "completed", label: "Dokončené", count: completedContracts.length },
      ];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
            Moje aktivity
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            {isClient
              ? "Prehľad vašich otvorených dopytov, prebiehajúcich zákaziek a histórie."
              : "Sledujte vaše ponuky, aktívne zákazky a dokončené práce."}
          </p>
        </div>

        <Link
          href={isClient ? "/jobs/new" : "/jobs"}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold hover:opacity-95 shrink-0"
        >
          {isClient ? (
            <>
              <PlusIcon className="w-4 h-4" />
              <span>Nový dopyt</span>
            </>
          ) : (
            <>
              <SearchIcon className="w-4 h-4" />
              <span>Hľadať dopyty</span>
            </>
          )}
        </Link>
      </header>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setActiveTab(
                tab.id as "open" | "offers" | "in_progress" | "completed",
              )
            }
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-[8px] text-[13px] font-semibold border transition-colors whitespace-nowrap cursor-pointer",
              activeTab === tab.id
                ? "bg-carbon-steel text-light-surface border-carbon-steel"
                : "bg-light-surface text-light-on-surface-variant border-divider hover:text-light-on-surface",
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px]",
                activeTab === tab.id
                  ? "bg-craft-amber text-on-craft-amber"
                  : "bg-light-surface-container text-light-on-surface-variant",
              )}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Content */}
      <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 rounded-[8px] bg-light-surface-container animate-pulse"
              />
            ))}
          </div>
        ) : activeTab === "open" && isClient ? (
          openJobs.length === 0 ? (
            <EmptyBox text="Nemáte žiadne otvorené dopyty." />
          ) : (
            <ul className="divide-y divide-divider">
              {openJobs.map((job) => (
                <li key={job.id}>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-light-surface-container-low transition-colors"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-light-on-surface">
                          {job.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                          {job.offerCount} ponúk
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-light-on-surface-variant">
                        <span>{job.category}</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPinIcon className="w-3.5 h-3.5 text-craft-amber" />
                          {job.location}
                        </span>
                        <span>{formatDateSk(job.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[14px] font-bold text-light-on-surface">
                        {formatPriceRange(job.budget_min, job.budget_max)}
                      </span>
                      <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : activeTab === "offers" && !isClient ? (
          offers.length === 0 ? (
            <EmptyBox text="Zatiaľ ste neposlali žiadnu ponuku." />
          ) : (
            <ul className="divide-y divide-divider">
              {offers.map((offer) => {
                const statusMeta = getStatusMeta(offer.status);
                return (
                  <li key={offer.id}>
                    <Link
                      href={`/jobs/${offer.job_request_id}`}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-light-surface-container-low transition-colors"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-light-on-surface">
                            {offer.jobTitle}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[11px] font-medium border",
                              statusMeta.className,
                            )}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-light-on-surface-variant">
                          <span>Klient: {offer.clientName}</span>
                          {offer.jobLocation && (
                            <span className="inline-flex items-center gap-1">
                              <MapPinIcon className="w-3.5 h-3.5 text-craft-amber" />
                              {offer.jobLocation}
                            </span>
                          )}
                          <span>{formatDateSk(offer.created_at)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[14px] font-bold text-light-on-surface">
                          {Math.round(offer.price)} €
                        </span>
                        <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )
        ) : (
          (() => {
            const list =
              activeTab === "completed" ? completedContracts : activeContracts;
            if (list.length === 0) {
              return (
                <EmptyBox
                  text={
                    activeTab === "completed"
                      ? "Zatiaľ nemáte žiadne dokončené zákazky."
                      : "Momentálne nemáte žiadne aktívne zákazky."
                  }
                />
              );
            }
            return (
              <ul className="divide-y divide-divider">
                {list.map((contract) => {
                  const statusMeta = getStatusMeta(contract.status);
                  return (
                    <li key={contract.id}>
                      <Link
                        href={`/contracts/${contract.id}`}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-light-surface-container-low transition-colors"
                      >
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-semibold text-light-on-surface">
                              {contract.jobTitle}
                            </span>
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[11px] font-medium border",
                                statusMeta.className,
                              )}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-light-on-surface-variant">
                            <span>
                              {isClient ? "Majster" : "Klient"}:{" "}
                              {contract.counterpartyName}
                            </span>
                            {contract.jobLocation && (
                              <span className="inline-flex items-center gap-1">
                                <MapPinIcon className="w-3.5 h-3.5 text-craft-amber" />
                                {contract.jobLocation}
                              </span>
                            )}
                            <span>{formatDateSk(contract.created_at)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[14px] font-bold text-light-on-surface">
                            {Math.round(contract.final_price)} €
                          </span>
                          <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant" />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            );
          })()
        )}
      </section>
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="p-10 text-center text-[14px] text-light-on-surface-variant">
      {text}
    </div>
  );
}
