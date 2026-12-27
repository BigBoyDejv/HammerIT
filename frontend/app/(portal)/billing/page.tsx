"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDateSk } from "@/lib/constants";
import { subscriptionService } from "@/lib/services/subscriptionService";
import {
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  ShieldCheckIcon,
} from "../../components/Icons";
import { usePortal } from "../../components/PortalShell";

export default function BillingPage() {
  const { userId, profile, subscription, refreshSubscription } = usePortal();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (profile.role !== "craftsman") {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-12">
        <div className="rounded-[12px] bg-light-surface border border-divider p-8 text-center flex flex-col items-center gap-3">
          <h1 className="font-display text-[20px] font-bold text-light-on-surface">
            Majstruj je pre zákazníkov zadarmo
          </h1>
          <p className="text-[14px] text-light-on-surface-variant">
            Predplatné Majstruj Premium sa vzťahuje len na remeselníkov
            odpovedajúcich na dopyty.
          </p>
          <Link
            href="/dashboard"
            className="text-[13px] font-semibold text-craft-amber hover:underline"
          >
            Späť na Prehľad
          </Link>
        </div>
      </div>
    );
  }

  const isTrialing = subscription?.status === "trialing";
  const isActive = subscription?.status === "active";
  const daysLeft = isTrialing && subscription?.trial_end
    ? Math.max(
        0,
        Math.ceil(
          (new Date(subscription.trial_end).getTime() - Date.now()) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : 0;

  async function handleActivate() {
    setError(null);
    setFeedback(null);
    setBusy(true);
    try {
      await subscriptionService.activateSubscription(userId);
      await refreshSubscription();
      setFeedback("Majstruj Premium bolo úspešne aktivované.");
    } catch (err) {
      console.error("Activation failed:", err);
      setError(
        "Nepodarilo sa aktivovať predplatné. Skontrolujte oprávnenia v databáze.",
      );
    } finally {
      setBusy(false);
    }
  }

  const benefits = [
    "Neobmedzené odosielanie cenových ponúk klientom",
    "Prioritné zobrazenie v katalógu overených majstrov",
    "Okamžité notifikácie o nových dopytoch v okolí",
    "Priamy chat s klientmi bez sprostredkovateľských prirážok",
  ];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-10 flex flex-col gap-6">
      <header className="max-w-2xl">
        <h1 className="font-display text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] font-bold text-light-on-surface tracking-[-0.025em]">
          Majstruj <span className="text-craft-amber">Premium</span>
        </h1>
        <p className="text-[15px] text-light-on-surface-variant mt-2">
          Získavajte viac zákaziek priamo z vášho okolia. Jedna zákazka vám
          zvyčajne pokryje predplatné na mesiace dopredu.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-[10px] bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-light-error"
        >
          {error}
        </p>
      )}
      {feedback && (
        <p
          role="status"
          className="rounded-[10px] bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13px] text-emerald-900"
        >
          {feedback}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Status Card */}
        <div className="flex flex-col gap-5">
          {isTrialing && (
            <section className="rounded-[12px] bg-amber-50 border border-amber-200 p-6 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[8px] bg-white border border-amber-200 flex items-center justify-center text-craft-amber shrink-0">
                  <ClockIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-[18px] font-bold text-amber-950">
                    Skúšobná verzia (TRIAL)
                  </h2>
                  <p className="text-[14px] text-amber-900/85 mt-1">
                    Bezplatný prístup končí o <strong>{daysLeft} dní</strong> (
                    {formatDateSk(subscription?.trial_end)}).
                  </p>
                </div>
              </div>
              <div className="h-2 rounded-full bg-amber-200/70 overflow-hidden">
                <div
                  className="h-full bg-craft-amber rounded-full transition-all"
                  style={{ width: `${Math.min(100, (daysLeft / 14) * 100)}%` }}
                />
              </div>
            </section>
          )}

          {isActive && (
            <section className="rounded-[12px] bg-emerald-50 border border-emerald-200 p-6 flex items-start gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                <CheckCircleIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-[18px] font-bold text-emerald-950">
                  Máte aktívne Majstruj Premium
                </h2>
                <p className="text-[14px] text-emerald-900/80 mt-1">
                  Členstvo je aktívne do{" "}
                  <strong>
                    {formatDateSk(subscription?.current_period_end)}
                  </strong>
                  .
                </p>
              </div>
            </section>
          )}

          <section className="rounded-[12px] bg-light-surface border border-divider p-6 flex flex-col gap-3">
            <h2 className="font-display text-[16px] font-bold text-light-on-surface">
              Čo získate s členstvom
            </h2>
            <ul className="flex flex-col gap-3">
              {benefits.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-2.5 text-[14px] text-light-on-surface-variant"
                >
                  <ShieldCheckIcon className="w-4 h-4 text-craft-amber mt-0.5 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Plan Card */}
        <section className="rounded-[12px] bg-carbon-steel text-light-surface p-6 sm:p-8 border border-dark-outline flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-craft-amber">
              Mesačný plán
            </span>
            <CreditCardIcon className="w-5 h-5 text-craft-amber" />
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-[42px] leading-[46px] font-bold">
              19 €
            </span>
            <span className="text-[14px] text-dark-on-surface-variant">
              / mesiac
            </span>
          </div>

          <p className="text-[14px] text-dark-on-surface-variant">
            Bez viazanosti. Predplatné môžete kedykoľvek zrušiť priamo v
            nastaveniach účtu.
          </p>

          <button
            type="button"
            disabled={busy || isActive}
            onClick={handleActivate}
            className="w-full min-h-[48px] px-6 rounded-[8px] bg-craft-amber text-on-craft-amber text-[15px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isActive
              ? "Členstvo je aktívne"
              : busy
                ? "Aktivujem…"
                : "Aktivovať Majstruj Premium"}
          </button>
        </section>
      </div>
    </div>
  );
}
