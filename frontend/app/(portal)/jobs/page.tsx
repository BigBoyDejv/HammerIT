"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateSk,
  formatPriceRange,
  getStatusMeta,
  JOB_CATEGORIES,
} from "@/lib/constants";
import { jobService, type JobWithClient } from "@/lib/services/jobService";
import { cn } from "@/lib/cn";
import {
  BriefcaseIcon,
  ChevronRightIcon,
  FilterIcon,
  MapIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
} from "../../components/Icons";
import { usePortal } from "../../components/PortalShell";

export default function JobsPage() {
  const { userId, profile } = usePortal();
  const [jobs, setJobs] = useState<JobWithClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await jobService.getAllJobs({
        category: category || undefined,
        location: location.trim() || undefined,
        minBudget: minBudget ? Number(minBudget) : undefined,
        maxBudget: maxBudget ? Number(maxBudget) : undefined,
        craftsmanId: profile.role === "craftsman" ? userId : undefined,
      });
      setJobs(data);
    } catch (err) {
      console.error("Failed loading jobs:", err);
      setError("Nepodarilo sa načítať zoznam dopytov.");
    } finally {
      setLoading(false);
    }
  }, [category, location, minBudget, maxBudget, profile.role, userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadJobs();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadJobs]);

  const hasFilters = Boolean(category || location || minBudget || maxBudget);

  function resetFilters() {
    setCategory("");
    setLocation("");
    setMinBudget("");
    setMaxBudget("");
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] md:leading-[38px] font-bold text-light-on-surface tracking-[-0.02em]">
            Otvorené dopyty
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            {profile.role === "craftsman"
              ? "Požiadavky klientov, na ktoré môžete odoslať svoju cenovú ponuku."
              : "Prehľad aktuálnych požiadaviek zadaných v sieti Majstruj."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/map"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-light-surface border border-divider text-[13px] font-semibold text-light-on-surface hover:border-light-outline-strong transition-colors"
          >
            <MapIcon className="w-4 h-4 text-craft-amber" />
            <span>Mapa dopytov</span>
          </Link>
          {profile.role === "client" && (
            <Link
              href="/jobs/new"
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold hover:opacity-95 transition-opacity"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Nový dopyt</span>
            </Link>
          )}
        </div>
      </header>

      {/* Filter Bar */}
      <section className="rounded-[12px] bg-light-surface border border-divider p-4 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Hľadať podľa mesta alebo okresu…"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-[8px] bg-light-surface border border-divider text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-outline-strong"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              "inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[8px] border text-[13px] font-semibold transition-colors cursor-pointer",
              showFilters || minBudget || maxBudget
                ? "bg-carbon-steel text-light-surface border-carbon-steel"
                : "bg-light-surface-container text-light-on-surface border-divider hover:border-light-outline-strong",
            )}
          >
            <FilterIcon className="w-4 h-4" />
            <span>Rozpočet</span>
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[8px] border border-divider text-[13px] font-medium text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              Zrušiť filtre
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory("")}
            className={cn(
              "shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer",
              category === ""
                ? "bg-carbon-steel text-light-surface border-carbon-steel"
                : "bg-light-surface-container text-light-on-surface-variant border-divider hover:text-light-on-surface",
            )}
          >
            Všetky
          </button>
          {JOB_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(category === cat ? "" : cat)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap",
                category === cat
                  ? "bg-craft-amber text-on-craft-amber border-craft-amber"
                  : "bg-light-surface-container text-light-on-surface-variant border-divider hover:text-light-on-surface",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Budget Filters */}
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-divider">
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface-variant">
                Min. rozpočet (€)
              </span>
              <input
                type="number"
                min={0}
                value={minBudget}
                onChange={(e) => setMinBudget(e.target.value)}
                placeholder="0"
                className="min-h-[40px] px-3 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface-variant">
                Max. rozpočet (€)
              </span>
              <input
                type="number"
                min={0}
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder="5000"
                className="min-h-[40px] px-3 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
              />
            </label>
          </div>
        )}
      </section>

      {/* Results */}
      {error && (
        <p
          role="alert"
          className="rounded-[10px] bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-light-error"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 rounded-[12px] bg-light-surface border border-divider animate-pulse"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-[12px] bg-light-surface border border-divider p-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-[10px] bg-light-surface-container border border-divider flex items-center justify-center text-light-on-surface-variant">
            <BriefcaseIcon />
          </div>
          <p className="text-[15px] font-semibold text-light-on-surface">
            Žiadne dopyty nezodpovedajú filtru
          </p>
          <p className="text-[13px] text-light-on-surface-variant max-w-md">
            Skúste upraviť kategóriu, lokalitu alebo rozpočtové rozpätie.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => {
            const statusMeta = getStatusMeta(job.status);
            return (
              <Link
                key={job.id}
                href={`/jobs/${job.id}`}
                className="group rounded-[12px] bg-light-surface border border-divider p-5 flex flex-col justify-between gap-4 hover:border-craft-amber transition-colors"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-light-surface-container border border-divider text-[12px] font-medium text-light-on-surface">
                        {job.category}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border",
                          statusMeta.className,
                        )}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                    <span className="text-[12px] text-light-on-surface-variant shrink-0">
                      {formatDateSk(job.created_at)}
                    </span>
                  </div>

                  <h2 className="font-display text-[17px] leading-[23px] font-bold text-light-on-surface group-hover:text-warm-bronze transition-colors">
                    {job.title}
                  </h2>

                  <p className="text-[13px] leading-[19px] text-light-on-surface-variant line-clamp-2">
                    {job.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-divider flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-[13px] text-light-on-surface-variant min-w-0">
                    <MapPinIcon className="w-4 h-4 text-craft-amber shrink-0" />
                    <span className="truncate">{job.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[14px] font-bold text-light-on-surface">
                      {formatPriceRange(job.budget_min, job.budget_max)}
                    </span>
                    <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
