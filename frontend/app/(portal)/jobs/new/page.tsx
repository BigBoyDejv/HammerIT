"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { formatPriceRange, JOB_CATEGORIES } from "@/lib/constants";
import { jobService } from "@/lib/services/jobService";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  MapPinIcon,
  NavigationIcon,
} from "../../../components/Icons";
import { usePortal } from "../../../components/PortalShell";

type AddressSuggestion = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

export default function CreateJobPage() {
  const router = useRouter();
  const { userId, profile } = usePortal();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [addressQuery, setAddressQuery] = useState("");
  const [addressDetails, setAddressDetails] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");

  useEffect(() => {
    if (addressQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery)}&limit=5&countrycodes=sk,cz`,
          { headers: { "Accept-Language": "sk" } },
        );
        if (!res.ok) return;
        const data = (await res.json()) as AddressSuggestion[];
        setSuggestions(data);
      } catch {
        // Ignore autocomplete network errors
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [addressQuery]);

  if (profile.role !== "client") {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[12px] bg-light-surface border border-divider p-8 text-center flex flex-col items-center gap-4">
          <h1 className="font-display text-[22px] font-bold text-light-on-surface">
            Nové dopyty zadávajú zákazníci
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Ste prihlásený ako remeselník. Prezrite si otvorené požiadavky a
            odošlite na ne ponuku.
          </p>
          <Link
            href="/jobs"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold"
          >
            Prehliadať dopyty
          </Link>
        </div>
      </div>
    );
  }

  function handleGetLocation() {
    if (!navigator.geolocation) {
      setError("Geolokácia nie je podporovaná vaším prehliadačom.");
      return;
    }
    setError(null);
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLat(latitude);
        setLng(longitude);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=14&addressdetails=1`,
            { headers: { "Accept-Language": "sk" } },
          );
          if (res.ok) {
            const data = (await res.json()) as { display_name?: string };
            if (data.display_name) setAddressQuery(data.display_name);
          }
        } catch {
          // Keep coords even if reverse geocode fails
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        setError("Nepodarilo sa získať vašu polohu. Zadajte adresu ručne.");
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function handleNext() {
    setError(null);
    if (step === 1) {
      if (title.trim().length < 4) {
        setError("Zadajte prosím výstižný názov práce.");
        return;
      }
      if (!category) {
        setError("Vyberte kategóriu remesla.");
        return;
      }
      if (description.trim().length < 10) {
        setError("Popíšte prácu podrobnejšie (aspoň 10 znakov).");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (addressQuery.trim().length < 3) {
        setError("Zadajte mesto alebo adresu realizácie.");
        return;
      }
      setStep(3);
    }
  }

  async function handleSubmit() {
    setError(null);
    const minVal = budgetMin ? Number(budgetMin) : null;
    const maxVal = budgetMax ? Number(budgetMax) : null;

    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      setError("Minimálny rozpočet nemôže byť vyšší ako maximálny.");
      return;
    }

    const finalLocation = addressDetails.trim()
      ? `${addressQuery.trim()} (${addressDetails.trim()})`
      : addressQuery.trim();

    setSubmitting(true);
    try {
      const created = await jobService.createJob({
        client_id: userId,
        title: title.trim(),
        description: description.trim(),
        category,
        location: finalLocation,
        budget_min: minVal,
        budget_max: maxVal,
        lat,
        lng,
        status: "open",
      });
      router.push(`/jobs/${created.id}`);
    } catch (err) {
      console.error("Error creating job:", err);
      setError("Nepodarilo sa uložiť dopyt. Skúste to prosím znova.");
      setSubmitting(false);
    }
  }

  const stepsMeta = [
    { num: 1, label: "Popis práce" },
    { num: 2, label: "Lokalita" },
    { num: 3, label: "Rozpočet a súhrn" },
  ];

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-light-on-surface-variant hover:text-light-on-surface w-fit"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          <span>Späť na dopyty</span>
        </Link>
        <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
          Nový dopyt
        </h1>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-2">
        {stepsMeta.map((s) => (
          <li
            key={s.num}
            className={cn(
              "rounded-[10px] border px-3 py-2.5 flex items-center gap-2 text-[13px] font-medium",
              step === s.num
                ? "bg-carbon-steel text-light-surface border-carbon-steel"
                : step > s.num
                  ? "bg-amber-50 text-amber-900 border-amber-200"
                  : "bg-light-surface text-light-on-surface-variant border-divider",
            )}
          >
            <span
              className={cn(
                "w-6 h-6 rounded-full text-[12px] font-bold flex items-center justify-center shrink-0",
                step === s.num
                  ? "bg-craft-amber text-on-craft-amber"
                  : step > s.num
                    ? "bg-emerald-600 text-white"
                    : "bg-light-surface-container text-light-on-surface-variant",
              )}
            >
              {step > s.num ? "✓" : s.num}
            </span>
            <span className="truncate hidden sm:inline">{s.label}</span>
          </li>
        ))}
      </ol>

      <section className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-5">
        {error && (
          <p
            role="alert"
            className="rounded-[8px] bg-red-50 border border-red-200 px-4 py-2.5 text-[13px] text-light-error"
          >
            {error}
          </p>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-5">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-light-on-surface">
                Názov práce
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="napr. Výmena elektrických zásuviek v byte"
                className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
              />
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-light-on-surface">
                Kategória remesla
              </span>
              <div className="flex flex-wrap gap-2">
                {JOB_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "px-3.5 py-2 rounded-[8px] text-[13px] font-medium border transition-colors cursor-pointer",
                      category === cat
                        ? "bg-craft-amber text-on-craft-amber border-craft-amber"
                        : "bg-light-surface-container text-light-on-surface border-divider hover:border-light-outline-strong",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-light-on-surface">
                Podrobný popis práce
              </span>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Opíšte rozsah prác, stav priestoru, materiál a preferovaný termín realizácie…"
                className="w-full px-4 py-3 rounded-[8px] bg-light-surface border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong resize-y"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2 relative">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="job-location-input"
                  className="text-[13px] font-medium text-light-on-surface"
                >
                  Adresa alebo obec realizácie
                </label>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={geoLoading}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-craft-amber hover:text-warm-bronze cursor-pointer disabled:opacity-60"
                >
                  <NavigationIcon className="w-3.5 h-3.5" />
                  <span>
                    {geoLoading ? "Zisťujem polohu…" : "Použiť moju polohu"}
                  </span>
                </button>
              </div>
              <input
                id="job-location-input"
                type="text"
                value={addressQuery}
                onChange={(e) => {
                  setAddressQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Začnite písať mesto alebo ulicu (napr. Bratislava, Košice)…"
                className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
              />
              {showSuggestions && suggestions.length > 0 && (
                <ul className="absolute z-20 left-0 right-0 top-[76px] rounded-[10px] bg-light-surface border border-divider shadow-lg overflow-hidden divide-y divide-divider">
                  {suggestions.map((s) => (
                    <li key={s.place_id}>
                      <button
                        type="button"
                        onClick={() => {
                          setAddressQuery(s.display_name);
                          setLat(parseFloat(s.lat));
                          setLng(parseFloat(s.lon));
                          setShowSuggestions(false);
                        }}
                        className="w-full text-left px-4 py-3 text-[13px] text-light-on-surface hover:bg-light-surface-container flex items-start gap-2 cursor-pointer"
                      >
                        <MapPinIcon className="w-4 h-4 text-craft-amber mt-0.5 shrink-0" />
                        <span>{s.display_name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {lat !== null && lng !== null && (
                <p className="text-[12px] text-emerald-700 inline-flex items-center gap-1.5">
                  <CheckCircleIcon className="w-4 h-4" />
                  <span>Poloha uložená pre zobrazenie na mape</span>
                </p>
              )}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-light-on-surface">
                Doplňujúce detaily adresy (voliteľné)
              </span>
              <input
                type="text"
                value={addressDetails}
                onChange={(e) => setAddressDetails(e.target.value)}
                placeholder="napr. 3. poschodie, parkovanie vo dvore"
                className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-light-on-surface">
                  Rozpočet od (€, voliteľné)
                </span>
                <input
                  type="number"
                  min={0}
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                  placeholder="100"
                  className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-light-on-surface">
                  Rozpočet do (€, voliteľné)
                </span>
                <input
                  type="number"
                  min={0}
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  placeholder="350"
                  className="w-full min-h-[48px] px-4 rounded-[8px] bg-light-surface border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
                />
              </label>
            </div>

            <div className="rounded-[10px] bg-light-surface-container border border-divider p-4 flex flex-col gap-3">
              <h2 className="font-display text-[15px] font-bold text-light-on-surface">
                Rekapitulácia dopytu
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <div>
                  <dt className="text-light-on-surface-variant">Názov</dt>
                  <dd className="font-semibold text-light-on-surface">{title}</dd>
                </div>
                <div>
                  <dt className="text-light-on-surface-variant">Kategória</dt>
                  <dd className="font-semibold text-light-on-surface">
                    {category}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-light-on-surface-variant">Lokalita</dt>
                  <dd className="font-semibold text-light-on-surface">
                    {addressDetails.trim()
                      ? `${addressQuery.trim()} (${addressDetails.trim()})`
                      : addressQuery.trim()}
                  </dd>
                </div>
                <div>
                  <dt className="text-light-on-surface-variant">Rozpočet</dt>
                  <dd className="font-semibold text-light-on-surface">
                    {formatPriceRange(
                      budgetMin ? Number(budgetMin) : null,
                      budgetMax ? Number(budgetMax) : null,
                    )}
                  </dd>
                </div>
              </dl>
              <p className="text-[13px] text-light-on-surface-variant border-t border-divider pt-3 whitespace-pre-line">
                {description}
              </p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="pt-4 border-t border-divider flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((prev) => (prev === 3 ? 2 : 1));
              }}
              className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-[8px] border border-divider text-[14px] font-semibold text-light-on-surface hover:border-light-outline-strong cursor-pointer"
            >
              Späť
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer"
            >
              Pokračovať
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-70"
            >
              {submitting ? "Zverejňujem…" : "Zverejniť dopyt"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
