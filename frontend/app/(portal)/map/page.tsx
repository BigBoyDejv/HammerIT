"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import {
  formatPriceRange,
  getDistanceKm,
  JOB_CATEGORIES,
} from "@/lib/constants";
import { jobService, type JobWithClient } from "@/lib/services/jobService";
import {
  ChevronRightIcon,
  MapPinIcon,
  NavigationIcon,
} from "../../components/Icons";

const JobsLeafletMap = dynamic(
  () => import("../../components/JobsLeafletMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[520px] md:h-[600px] rounded-[12px] bg-light-surface border border-divider animate-pulse flex items-center justify-center text-[13px] text-light-on-surface-variant">
        Načítavam mapu…
      </div>
    ),
  },
);

const DEFAULT_CENTER: [number, number] = [48.669, 19.699]; // Slovakia center

export default function JobMapPage() {
  const [jobs, setJobs] = useState<JobWithClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [geoLoading, setGeoLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");

  useEffect(() => {
    void jobService
      .getAllJobs({ category: category || undefined })
      .then((data) => setJobs(data))
      .catch((err) => console.error("Map load error:", err))
      .finally(() => setLoading(false));
  }, [category]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (userLocation && radiusKm && job.lat != null && job.lng != null) {
        const dist = getDistanceKm(
          userLocation[0],
          userLocation[1],
          job.lat,
          job.lng,
        );
        return dist <= radiusKm;
      }
      return true;
    });
  }, [jobs, userLocation, radiusKm]);

  const mappedJobsCount = filteredJobs.filter(
    (j) => j.lat != null && j.lng != null,
  ).length;

  function locateUser() {
    if (!navigator.geolocation) return;
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        if (!radiusKm) setRadiusKm(50);
        setGeoLoading(false);
      },
      () => setGeoLoading(false),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
            Mapa dopytov
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            {mappedJobsCount} dopytov so súradnicami ({filteredJobs.length} celkovo)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={locateUser}
            disabled={geoLoading}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-[8px] bg-carbon-steel text-light-surface text-[13px] font-semibold cursor-pointer disabled:opacity-60"
          >
            <NavigationIcon className="w-4 h-4 text-craft-amber" />
            <span>{geoLoading ? "Zisťujem…" : "Moja poloha"}</span>
          </button>

          <div className="inline-flex md:hidden p-1 rounded-[8px] bg-light-surface border border-divider">
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={cn(
                "px-3 py-1 rounded-[6px] text-[12px] font-semibold cursor-pointer",
                viewMode === "map"
                  ? "bg-craft-amber text-on-craft-amber"
                  : "text-light-on-surface-variant",
              )}
            >
              Mapa
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "px-3 py-1 rounded-[6px] text-[12px] font-semibold cursor-pointer",
                viewMode === "list"
                  ? "bg-craft-amber text-on-craft-amber"
                  : "text-light-on-surface-variant",
              )}
            >
              Zoznam
            </button>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="rounded-[12px] bg-light-surface border border-divider p-3.5 flex flex-wrap items-center gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Kategória"
          className="min-h-[40px] px-3 rounded-[8px] border border-divider bg-light-surface text-[13px]"
        >
          <option value="">Všetky kategórie</option>
          {JOB_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {userLocation && (
          <div className="flex items-center gap-1.5">
            {[10, 25, 50, 100].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setRadiusKm(radiusKm === km ? null : km)}
                className={cn(
                  "px-2.5 py-1.5 rounded-[6px] text-[12px] font-semibold border cursor-pointer",
                  radiusKm === km
                    ? "bg-craft-amber text-on-craft-amber border-craft-amber"
                    : "bg-light-surface-container text-light-on-surface-variant border-divider",
                )}
              >
                {km} km
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div
          className={cn(
            "lg:col-span-2",
            viewMode === "list" && "hidden md:block",
          )}
        >
          <JobsLeafletMap
            jobs={filteredJobs}
            center={userLocation ?? DEFAULT_CENTER}
            userLocation={userLocation}
            radiusKm={radiusKm}
          />
        </div>

        <aside
          className={cn(
            "rounded-[12px] bg-light-surface border border-divider overflow-hidden max-h-[600px] overflow-y-auto",
            viewMode === "map" && "hidden md:block",
          )}
        >
          <div className="px-4 py-3 border-b border-divider font-display text-[15px] font-bold text-light-on-surface">
            Dopyty ({filteredJobs.length})
          </div>
          {loading ? (
            <div className="p-6 text-[13px] text-light-on-surface-variant">
              Načítavam…
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="p-6 text-[13px] text-light-on-surface-variant">
              Žiadne dopyty v zvolenej oblasti.
            </div>
          ) : (
            <ul className="divide-y divide-divider">
              {filteredJobs.map((job) => (
                <li key={job.id}>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="p-4 flex items-center justify-between gap-2 hover:bg-light-surface-container-low transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-warm-bronze">
                        {job.category}
                      </p>
                      <p className="text-[14px] font-semibold text-light-on-surface truncate">
                        {job.title}
                      </p>
                      <p className="text-[12px] text-light-on-surface-variant truncate inline-flex items-center gap-1 max-w-full">
                        <MapPinIcon className="w-3 h-3 text-craft-amber shrink-0" />
                        <span className="truncate">{job.location}</span>
                      </p>
                      <p className="text-[12px] font-bold text-light-on-surface mt-1">
                        {formatPriceRange(job.budget_min, job.budget_max)}
                      </p>
                    </div>
                    <ChevronRightIcon className="w-4 h-4 text-light-on-surface-variant shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
