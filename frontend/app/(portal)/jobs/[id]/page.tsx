"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateSk,
  formatPriceRange,
  getInitials,
  getStatusMeta,
} from "@/lib/constants";
import { jobService, type JobDetail } from "@/lib/services/jobService";
import { offerService } from "@/lib/services/offerService";
import { subscriptionService } from "@/lib/services/subscriptionService";
import { cn } from "@/lib/cn";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ClockIcon,
  CreditCardIcon,
  MapPinIcon,
  MessageSquareIcon,
  PhoneIcon,
} from "../../../components/Icons";
import { usePortal } from "../../../components/PortalShell";

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;
  const { userId, profile, subscription } = usePortal();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionOfferId, setActionOfferId] = useState<string | null>(null);

  const loadJob = useCallback(
    async (silent = false) => {
      if (!jobId) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const data = await jobService.getJobById(jobId);
        setJob(data);
      } catch (err) {
        console.error("Failed loading job:", err);
        setError("Nepodarilo sa načítať detail dopytu.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [jobId],
  );

  useEffect(() => {
    void loadJob();
  }, [loadJob]);

  async function handleOfferSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    setError(null);
    setFeedback(null);

    const numPrice = Number(price);
    if (!numPrice || numPrice <= 0) {
      setError("Zadajte platnú cenu ponuky v eurách.");
      return;
    }
    if (message.trim().length < 5) {
      setError("Napíšte prosím krátku správu k vašej ponuke.");
      return;
    }

    setSubmitting(true);
    try {
      await offerService.createOffer({
        job_request_id: job.id,
        craftsman_id: userId,
        price: numPrice,
        estimated_duration: duration.trim() || null,
        message: message.trim(),
        status: "pending",
      });
      setPrice("");
      setDuration("");
      setMessage("");
      setFeedback("Ponuka bola úspešne odoslaná klientovi.");
      await loadJob(true);
    } catch (err) {
      console.error("Error submitting offer:", err);
      setError("Nepodarilo sa odoslať ponuku. Skúste to znova.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOfferAction(
    offerId: string,
    action: "accepted" | "rejected",
  ) {
    setError(null);
    setFeedback(null);
    setActionOfferId(offerId);
    try {
      await offerService.updateOfferStatus(offerId, action, userId);
      setFeedback(
        action === "accepted"
          ? "Ponuka bola prijatá a zmluva bola vytvorená. Nájdete ju v sekcii Aktivity."
          : "Ponuka bola zamietnutá.",
      );
      await loadJob(true);
    } catch (err) {
      console.error("Error updating offer:", err);
      setError("Nepodarilo sa spracovať ponuku. Skúste to znova.");
    } finally {
      setActionOfferId(null);
    }
  }

  if (loading) {
    return (
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <div className="h-64 rounded-[12px] bg-light-surface border border-divider animate-pulse" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[12px] bg-light-surface border border-divider p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[15px] font-semibold text-light-on-surface">
            {error || "Dopyt nebol nájdený."}
          </p>
          <Link
            href="/jobs"
            className="text-[13px] font-semibold text-craft-amber hover:underline"
          >
            Späť na zoznam dopytov
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = job.client_id === userId;
  const isCraftsman = profile.role === "craftsman";
  const statusMeta = getStatusMeta(job.status);
  const offers = job.job_offers ?? [];
  const myActiveOffer = offers.find(
    (o) =>
      o.craftsman_id === userId &&
      (o.status === "pending" || o.status === "accepted"),
  );
  const hasSubscriptionAccess =
    !isCraftsman || subscriptionService.checkAccess(subscription);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-light-on-surface-variant hover:text-light-on-surface w-fit"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>Späť na dopyty</span>
      </Link>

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
          {feedback}{" "}
          {feedback.includes("zmluva bola vytvorená") && (
            <Link href="/my-requests" className="font-semibold underline ml-1">
              Otvoriť Aktivity
            </Link>
          )}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Job Details */}
        <section className="lg:col-span-2 rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] bg-light-surface-container border border-divider text-[12px] font-semibold text-light-on-surface">
                {job.category}
              </span>
              <span
                className={cn(
                  "inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-medium border",
                  statusMeta.className,
                )}
              >
                {statusMeta.label}
              </span>
            </div>
            <span className="text-[12px] text-light-on-surface-variant">
              Pridané {formatDateSk(job.created_at)}
            </span>
          </div>

          <h1 className="font-display text-[24px] leading-[30px] sm:text-[28px] sm:leading-[34px] font-bold text-light-on-surface tracking-[-0.02em]">
            {job.title}
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-[10px] bg-light-surface-container border border-divider text-[13px]">
            <div className="flex items-start gap-2">
              <MapPinIcon className="w-4 h-4 text-craft-amber mt-0.5 shrink-0" />
              <div>
                <p className="text-light-on-surface-variant text-[12px]">
                  Lokalita
                </p>
                <p className="font-semibold text-light-on-surface">
                  {job.location}
                </p>
              </div>
            </div>
            <div>
              <p className="text-light-on-surface-variant text-[12px]">
                Odhadovaný rozpočet
              </p>
              <p className="font-display text-[18px] font-bold text-light-on-surface">
                {formatPriceRange(job.budget_min, job.budget_max)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="font-display text-[16px] font-bold text-light-on-surface">
              Popis požiadavky
            </h2>
            <p className="text-[15px] leading-[23px] text-light-on-surface-variant whitespace-pre-line">
              {job.description}
            </p>
          </div>
        </section>

        {/* Client Info Card */}
        <aside className="rounded-[12px] bg-light-surface border border-divider p-5 flex flex-col gap-4">
          <h2 className="font-display text-[15px] font-bold text-light-on-surface">
            Zadávateľ dopytu
          </h2>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-carbon-steel text-craft-amber font-bold text-[14px] flex items-center justify-center shrink-0">
              {getInitials(job.client?.full_name)}
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-light-on-surface truncate">
                {job.client?.full_name || "Zákazník"}
              </p>
              <p className="text-[12px] text-light-on-surface-variant">
                Klient Majstruj
              </p>
            </div>
          </div>

          {!isOwner && (
            <Link
              href={`/messages?user=${job.client_id}`}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] border border-divider bg-light-surface-container text-[13px] font-semibold text-light-on-surface hover:border-light-outline-strong transition-colors"
            >
              <MessageSquareIcon className="w-4 h-4 text-craft-amber" />
              <span>Napísať správu</span>
            </Link>
          )}
        </aside>
      </div>

      {/* Craftsman Offer Form */}
      {isCraftsman && !isOwner && (
        <section className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-4">
          <h2 className="font-display text-[18px] font-bold text-light-on-surface">
            Vaša ponuka
          </h2>

          {myActiveOffer ? (
            <div className="rounded-[10px] bg-light-surface-container border border-divider p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-[18px] font-bold text-light-on-surface">
                  {Math.round(myActiveOffer.price)} €
                </span>
                <span
                  className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium border",
                    getStatusMeta(myActiveOffer.status).className,
                  )}
                >
                  {getStatusMeta(myActiveOffer.status).label}
                </span>
              </div>
              {myActiveOffer.estimated_duration && (
                <p className="text-[13px] text-light-on-surface-variant inline-flex items-center gap-1.5">
                  <ClockIcon className="w-4 h-4" />
                  <span>Odhadovaný čas: {myActiveOffer.estimated_duration}</span>
                </p>
              )}
              <p className="text-[14px] text-light-on-surface whitespace-pre-line">
                {myActiveOffer.message}
              </p>
              <Link
                href={`/messages?user=${job.client_id}`}
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-craft-amber hover:text-warm-bronze w-fit"
              >
                <MessageSquareIcon className="w-4 h-4" />
                <span>Pokračovať v správe s klientom</span>
              </Link>
            </div>
          ) : job.status !== "open" ? (
            <p className="text-[14px] text-light-on-surface-variant">
              Tento dopyt už nie je otvorený na nové ponuky.
            </p>
          ) : !hasSubscriptionAccess ? (
            <div className="rounded-[10px] bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircleIcon className="w-5 h-5 text-warm-bronze mt-0.5 shrink-0" />
                <div>
                  <p className="text-[14px] font-semibold text-amber-950">
                    Pre odosielanie ponúk potrebujete aktívne členstvo
                  </p>
                  <p className="text-[13px] text-amber-900/80">
                    Vaša skúšobná verzia skončila. Aktivujte si Majstruj Premium
                    a odpovedajte na neobmedzený počet dopytov.
                  </p>
                </div>
              </div>
              <Link
                href="/billing"
                className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold"
              >
                <CreditCardIcon className="w-4 h-4" />
                <span>Otvoriť predplatné</span>
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleOfferSubmit}
              className="flex flex-col gap-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[13px] font-medium text-light-on-surface">
                    Vaša cena (€)
                  </span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="napr. 180"
                    className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[13px] font-medium text-light-on-surface">
                    Odhadovaný čas / termín
                  </span>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="napr. 1 deň, môžem v utorok"
                    className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-light-on-surface">
                  Správa pre klienta
                </span>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Stručne popíšte postup, čo zahŕňa cena a vašu dostupnosť…"
                  className="px-4 py-3 rounded-[8px] border border-divider text-[15px] focus:outline-none focus:border-light-outline-strong resize-y"
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-fit inline-flex items-center justify-center min-h-[46px] px-6 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-70"
              >
                {submitting ? "Odosielam ponuku…" : "Odoslať ponuku"}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Owner Offers List */}
      {isOwner && (
        <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
          <div className="px-5 py-4 border-b border-divider flex items-center justify-between gap-2">
            <h2 className="font-display text-[18px] font-bold text-light-on-surface">
              Prijaté ponuky
            </h2>
            <span className="text-[12px] font-medium px-2.5 py-0.5 rounded-full bg-light-surface-container border border-divider text-light-on-surface-variant">
              {offers.length}
            </span>
          </div>

          {offers.length === 0 ? (
            <div className="p-8 text-center text-[14px] text-light-on-surface-variant">
              Zatiaľ ste nedostali žiadne ponuky. Remeselníci vo vašom okolí si
              váš dopyt čoskoro všimnú.
            </div>
          ) : (
            <ul className="divide-y divide-divider">
              {offers.map((offer) => {
                const offerStatus = getStatusMeta(offer.status);
                const busy = actionOfferId === offer.id;
                return (
                  <li key={offer.id} className="p-5 flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-carbon-steel text-craft-amber text-[13px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(offer.craftsman?.full_name)}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/craftsmen/${offer.craftsman_id}`}
                            className="text-[15px] font-semibold text-light-on-surface hover:text-warm-bronze truncate block"
                          >
                            {offer.craftsman?.full_name || "Remeselník"}
                          </Link>
                          <div className="flex flex-wrap items-center gap-3 text-[12px] text-light-on-surface-variant">
                            <span>{formatDateSk(offer.created_at)}</span>
                            {offer.craftsman?.phone && (
                              <span className="inline-flex items-center gap-1">
                                <PhoneIcon className="w-3.5 h-3.5" />
                                {offer.craftsman.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border",
                            offerStatus.className,
                          )}
                        >
                          {offerStatus.label}
                        </span>
                        <span className="font-display text-[18px] font-bold text-light-on-surface">
                          {Math.round(offer.price)} €
                        </span>
                      </div>
                    </div>

                    {offer.estimated_duration && (
                      <p className="text-[13px] text-light-on-surface-variant inline-flex items-center gap-1.5">
                        <ClockIcon className="w-4 h-4 text-craft-amber" />
                        <span>Odhadovaný čas: {offer.estimated_duration}</span>
                      </p>
                    )}

                    <p className="text-[14px] leading-[21px] text-light-on-surface whitespace-pre-line">
                      {offer.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {offer.status === "pending" && job.status === "open" && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleOfferAction(offer.id, "accepted")
                            }
                            className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
                          >
                            {busy ? "Spracovávam…" : "Prijať ponuku"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleOfferAction(offer.id, "rejected")
                            }
                            className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-[8px] border border-divider bg-light-surface text-[13px] font-medium text-light-on-surface hover:border-red-300 hover:text-light-error cursor-pointer disabled:opacity-60"
                          >
                            Zamietnuť
                          </button>
                        </>
                      )}
                      <Link
                        href={`/messages?user=${offer.craftsman_id}`}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-[8px] border border-divider bg-light-surface-container text-[13px] font-medium text-light-on-surface hover:border-light-outline-strong"
                      >
                        <MessageSquareIcon className="w-4 h-4 text-craft-amber" />
                        <span>Správa</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
