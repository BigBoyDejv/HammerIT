"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { formatDateSk, getStatusMeta } from "@/lib/constants";
import {
  offerService,
  type OfferWithRelations,
} from "@/lib/services/offerService";
import { ChevronRightIcon, MapPinIcon } from "../../components/Icons";
import { usePortal } from "../../components/PortalShell";

type FilterStatus = "all" | "pending" | "accepted" | "rejected";

export default function MyOffersPage() {
  const { userId, profile } = usePortal();
  const [offers, setOffers] = useState<OfferWithRelations[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [loading, setLoading] = useState(profile.role === "craftsman");

  useEffect(() => {
    if (profile.role !== "craftsman") {
      return;
    }
    void offerService
      .getMyOffers(userId)
      .then((data) => setOffers(data))
      .catch((err) => console.error("Failed loading offers:", err))
      .finally(() => setLoading(false));
  }, [userId, profile.role]);

  if (profile.role !== "craftsman") {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-12">
        <div className="rounded-[12px] bg-light-surface border border-divider p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display text-[20px] font-bold">
            Sekcia pre remeselníkov
          </h1>
          <Link
            href="/my-requests"
            className="text-[13px] font-semibold text-craft-amber hover:underline"
          >
            Prejsť na Moje aktivity
          </Link>
        </div>
      </div>
    );
  }

  const filtered =
    filter === "all" ? offers : offers.filter((o) => o.status === filter);

  const filterTabs: { id: FilterStatus; label: string }[] = [
    { id: "all", label: `Všetky (${offers.length})` },
    {
      id: "pending",
      label: `Čakajúce (${offers.filter((o) => o.status === "pending").length})`,
    },
    {
      id: "accepted",
      label: `Prijaté (${offers.filter((o) => o.status === "accepted").length})`,
    },
    {
      id: "rejected",
      label: `Zamietnuté (${offers.filter((o) => o.status === "rejected").length})`,
    },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <header>
        <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
          Moje ponuky
        </h1>
        <p className="text-[14px] text-light-on-surface-variant">
          Prehľad všetkých cenových ponúk, ktoré ste odoslali klientom.
        </p>
      </header>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              "px-3.5 py-2 rounded-[8px] text-[13px] font-semibold border whitespace-nowrap cursor-pointer transition-colors",
              filter === tab.id
                ? "bg-carbon-steel text-light-surface border-carbon-steel"
                : "bg-light-surface text-light-on-surface-variant border-divider hover:text-light-on-surface",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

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
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-[14px] text-light-on-surface-variant">
            Žiadne ponuky v tejto kategórii.
          </div>
        ) : (
          <ul className="divide-y divide-divider">
            {filtered.map((offer) => {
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
                          {offer.job?.title ?? "Dopyt"}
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
                        {offer.job?.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPinIcon className="w-3.5 h-3.5 text-craft-amber" />
                            {offer.job.location}
                          </span>
                        )}
                        {offer.estimated_duration && (
                          <span>Čas: {offer.estimated_duration}</span>
                        )}
                        <span>{formatDateSk(offer.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[15px] font-bold text-light-on-surface">
                        {Math.round(offer.price)} €
                      </span>
                      <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
