"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getInitials, JOB_CATEGORIES } from "@/lib/constants";
import {
  craftsmanService,
  type CraftsmanWithProfile,
} from "@/lib/services/craftsmanService";
import {
  ChevronRightIcon,
  ShieldCheckIcon,
  StarIcon,
} from "../../components/Icons";

export default function CraftsmenPage() {
  const [craftsmen, setCraftsmen] = useState<CraftsmanWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [specialization, setSpecialization] = useState("");
  const [minRate, setMinRate] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const loadCraftsmen = useCallback(async () => {
    setLoading(true);
    try {
      const data = await craftsmanService.getAllCraftsmen({
        specialization: specialization || undefined,
        minRate: minRate ? Number(minRate) : undefined,
        maxRate: maxRate ? Number(maxRate) : undefined,
        verified: verifiedOnly || undefined,
      });
      setCraftsmen(data);
    } catch (err) {
      console.error("Error loading craftsmen:", err);
    } finally {
      setLoading(false);
    }
  }, [specialization, minRate, maxRate, verifiedOnly]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCraftsmen();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadCraftsmen]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
          Overení majstri
        </h1>
        <p className="text-[14px] text-light-on-surface-variant">
          Prezrite si profily, hodinové sadzby a hodnotenia remeselníkov v sieti
          Majstruj.
        </p>
      </header>

      {/* Filters */}
      <section className="rounded-[12px] bg-light-surface border border-divider p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            Špecializácia
          </span>
          <select
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="min-h-[42px] px-3 rounded-[8px] border border-divider bg-light-surface text-[14px] focus:outline-none focus:border-light-outline-strong"
          >
            <option value="">Všetky remeslá</option>
            {JOB_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            Min. sadzba (€/hod)
          </span>
          <input
            type="number"
            min={0}
            value={minRate}
            onChange={(e) => setMinRate(e.target.value)}
            placeholder="0"
            className="min-h-[42px] px-3 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-medium text-light-on-surface-variant">
            Max. sadzba (€/hod)
          </span>
          <input
            type="number"
            min={0}
            value={maxRate}
            onChange={(e) => setMaxRate(e.target.value)}
            placeholder="80"
            className="min-h-[42px] px-3 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
          />
        </label>

        <label className="flex items-center gap-2.5 min-h-[42px] px-3 rounded-[8px] border border-divider bg-light-surface-container cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="h-4 w-4 accent-craft-amber"
          />
          <span className="text-[13px] font-medium text-light-on-surface">
            Len overení majstri
          </span>
        </label>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-52 rounded-[12px] bg-light-surface border border-divider animate-pulse"
            />
          ))}
        </div>
      ) : craftsmen.length === 0 ? (
        <div className="rounded-[12px] bg-light-surface border border-divider p-10 text-center text-[14px] text-light-on-surface-variant">
          Nenašli sa žiadni remeselníci zodpovedajúci zvoleným filtrom.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {craftsmen.map((c) => (
            <Link
              key={c.id}
              href={`/craftsmen/${c.user_id}`}
              className="group rounded-[12px] bg-light-surface border border-divider p-5 flex flex-col justify-between gap-4 hover:border-craft-amber transition-colors"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  {c.user?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.user.avatar_url}
                      alt={c.user.full_name}
                      className="w-12 h-12 rounded-full object-cover border border-divider shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-carbon-steel text-craft-amber font-display font-bold text-[15px] flex items-center justify-center shrink-0">
                      {getInitials(c.user?.full_name)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-[15px] font-bold text-light-on-surface truncate group-hover:text-warm-bronze transition-colors">
                        {c.user?.full_name || "Remeselník"}
                      </h2>
                      {(c.verified || c.user?.is_verified) && (
                        <ShieldCheckIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[12px] text-light-on-surface-variant mt-0.5">
                      <StarIcon filled className="w-3.5 h-3.5 text-craft-amber" />
                      <span className="font-semibold text-light-on-surface">
                        {(c.rating_avg ?? 0).toFixed(1)}
                      </span>
                      <span>· {c.total_jobs ?? 0} zákaziek</span>
                    </div>
                  </div>
                </div>

                {c.specialization?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.specialization.slice(0, 3).map((spec) => (
                      <span
                        key={spec}
                        className="px-2 py-0.5 rounded-[6px] bg-light-surface-container border border-divider text-[11px] font-medium text-light-on-surface"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                )}

                {c.user?.bio && (
                  <p className="text-[13px] leading-[18px] text-light-on-surface-variant line-clamp-2">
                    {c.user.bio}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-divider flex items-center justify-between gap-2 text-[13px]">
                <span className="font-bold text-light-on-surface">
                  {c.hourly_rate ? `${Math.round(c.hourly_rate)} €/hod` : "Cena dohodou"}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-craft-amber">
                  <span>Profil</span>
                  <ChevronRightIcon className="w-4 h-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
