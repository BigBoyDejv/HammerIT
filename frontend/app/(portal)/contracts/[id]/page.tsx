"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { formatDateSk, getInitials, getStatusMeta } from "@/lib/constants";
import {
  contractService,
  type ContractWithRelations,
} from "@/lib/services/contractService";
import { reviewService } from "@/lib/services/reviewService";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  MapPinIcon,
  MessageSquareIcon,
  PhoneIcon,
  StarIcon,
} from "../../../components/Icons";
import { usePortal } from "../../../components/PortalShell";

export default function ContractDetailPage() {
  const params = useParams<{ id: string }>();
  const contractId = params.id;
  const { userId } = usePortal();

  const [contract, setContract] = useState<ContractWithRelations | null>(null);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmMode, setConfirmMode] = useState<
    null | "report" | "confirm" | "dispute"
  >(null);
  const [disputeReason, setDisputeReason] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadContract = useCallback(async () => {
    if (!contractId) return;
    setLoading(true);
    setError(null);
    try {
      const [data, reviewed] = await Promise.all([
        contractService.getContractById(contractId),
        reviewService.hasReviewedContract(contractId, userId),
      ]);
      setContract(data);
      setHasReviewed(reviewed);
    } catch (err) {
      console.error("Error loading contract:", err);
      setError("Zmluva nebola nájdená alebo nemáte oprávnenie.");
    } finally {
      setLoading(false);
    }
  }, [contractId, userId]);

  useEffect(() => {
    void loadContract();
  }, [loadContract]);

  async function executeAction(action: "report" | "confirm" | "dispute") {
    if (!contract) return;
    if (action === "dispute" && disputeReason.trim().length < 5) {
      setError("Uveďte prosím krátky dôvod reklamácie.");
      return;
    }

    setError(null);
    setFeedback(null);
    setActionBusy(true);
    try {
      if (action === "report") {
        await contractService.reportFinished(contract.id);
        setFeedback("Práca bola nahlásená ako hotová. Čaká na potvrdenie klienta.");
      } else if (action === "confirm") {
        await contractService.confirmFinished(contract.id);
        setFeedback("Dokončenie práce bolo potvrdené. Môžete pridať hodnotenie.");
      } else {
        await contractService.raiseDispute(contract.id, disputeReason.trim());
        setFeedback("Reklamácia bola odoslaná remeselníkovi.");
        setDisputeReason("");
      }
      setConfirmMode(null);
      await loadContract();
    } catch (err) {
      console.error("Status update error:", err);
      setError("Nepodarilo sa aktualizovať stav zmluvy.");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!contract) return;
    setError(null);
    setReviewBusy(true);
    const isClient = contract.client_id === userId;
    try {
      await reviewService.createReview({
        contract_id: contract.id,
        reviewer_id: userId,
        reviewed_id: isClient ? contract.craftsman_id : contract.client_id,
        rating,
        comment: comment.trim() || null,
      });
      setHasReviewed(true);
      setFeedback("Ďakujeme za vaše hodnotenie.");
      setComment("");
    } catch (err) {
      console.error("Review error:", err);
      setError("Nepodarilo sa odoslať hodnotenie.");
    } finally {
      setReviewBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-64 rounded-[12px] bg-light-surface border border-divider animate-pulse" />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-[12px] bg-light-surface border border-divider p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[15px] font-semibold text-light-on-surface">
            {error || "Zmluva nebola nájdená."}
          </p>
          <Link
            href="/my-requests"
            className="text-[13px] font-semibold text-craft-amber hover:underline"
          >
            Späť na Moje aktivity
          </Link>
        </div>
      </div>
    );
  }

  const isClient = contract.client_id === userId;
  const isCraftsman = contract.craftsman_id === userId;
  const counterparty = isClient ? contract.craftsman : contract.client;
  const counterpartyId = isClient ? contract.craftsman_id : contract.client_id;
  const statusMeta = getStatusMeta(contract.status);

  const progressSteps = [
    { key: "active", label: "Prebieha" },
    { key: "pending_confirmation", label: "Čaká na potvrdenie" },
    { key: "completed", label: "Dokončená" },
  ];
  const currentStepIndex =
    contract.status === "completed"
      ? 2
      : contract.status === "pending_confirmation"
        ? 1
        : 0;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <Link
        href="/my-requests"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-light-on-surface-variant hover:text-light-on-surface w-fit"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>Späť na Aktivity</span>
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
          {feedback}
        </p>
      )}

      {/* Main Contract Card */}
      <section className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {contract.job?.category && (
                <span className="px-2.5 py-0.5 rounded-[6px] bg-light-surface-container border border-divider text-[12px] font-medium text-light-on-surface">
                  {contract.job.category}
                </span>
              )}
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[12px] font-medium border",
                  statusMeta.className,
                )}
              >
                {statusMeta.label}
              </span>
            </div>
            <h1 className="font-display text-[24px] leading-[30px] sm:text-[28px] font-bold text-light-on-surface tracking-[-0.02em]">
              {contract.job?.title || "Zákazka"}
            </h1>
          </div>

          <div className="rounded-[10px] bg-carbon-steel text-light-surface px-4 py-2.5 text-right shrink-0">
            <p className="text-[11px] text-dark-on-surface-variant">
              Dohodnutá cena
            </p>
            <p className="font-display text-[22px] font-bold text-craft-amber">
              {Math.round(contract.final_price)} €
            </p>
          </div>
        </div>

        {/* Status Progress */}
        {contract.status !== "disputed" ? (
          <ol className="grid grid-cols-3 gap-2 pt-2 border-t border-divider">
            {progressSteps.map((step, idx) => (
              <li
                key={step.key}
                className={cn(
                  "rounded-[8px] border px-3 py-2 text-center text-[12px] font-semibold",
                  idx <= currentStepIndex
                    ? "bg-amber-50 text-amber-900 border-amber-200"
                    : "bg-light-surface-container text-light-on-surface-variant border-divider",
                )}
              >
                {step.label}
              </li>
            ))}
          </ol>
        ) : (
          <div className="rounded-[10px] bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-[13px] text-red-900">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>
              K tejto zákazke bola nahlásená reklamácia. Dohodnite sa prosím v
              správach na náprave.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px] pt-2 border-t border-divider">
          {contract.job?.location && (
            <div className="flex items-start gap-2">
              <MapPinIcon className="w-4 h-4 text-craft-amber mt-0.5 shrink-0" />
              <div>
                <p className="text-light-on-surface-variant text-[12px]">
                  Lokalita
                </p>
                <p className="font-semibold text-light-on-surface">
                  {contract.job.location}
                </p>
              </div>
            </div>
          )}
          <div>
            <p className="text-light-on-surface-variant text-[12px]">
              Začiatok zmluvy
            </p>
            <p className="font-semibold text-light-on-surface">
              {formatDateSk(contract.started_at || contract.created_at)}
            </p>
          </div>
        </div>

        {contract.job?.description && (
          <p className="text-[14px] leading-[21px] text-light-on-surface-variant whitespace-pre-line">
            {contract.job.description}
          </p>
        )}

        {/* Counterparty */}
        <div className="rounded-[10px] bg-light-surface-container border border-divider p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-carbon-steel text-craft-amber font-bold text-[14px] flex items-center justify-center shrink-0">
              {getInitials(counterparty?.full_name)}
            </div>
            <div className="min-w-0">
              <p className="text-[12px] text-light-on-surface-variant">
                {isClient ? "Remeselník" : "Zákazník"}
              </p>
              <p className="text-[15px] font-semibold text-light-on-surface truncate">
                {counterparty?.full_name || "Používateľ"}
              </p>
              {counterparty?.phone && (
                <p className="text-[12px] text-light-on-surface-variant inline-flex items-center gap-1">
                  <PhoneIcon className="w-3.5 h-3.5" />
                  {counterparty.phone}
                </p>
              )}
            </div>
          </div>

          <Link
            href={`/messages?user=${counterpartyId}`}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[8px] bg-light-surface border border-divider text-[13px] font-semibold text-light-on-surface hover:border-craft-amber shrink-0"
          >
            <MessageSquareIcon className="w-4 h-4 text-craft-amber" />
            <span>Napísať správu</span>
          </Link>
        </div>

        {/* Inline Action Controls (No alert/prompt!) */}
        {isCraftsman && contract.status === "active" && (
          <div className="pt-2 border-t border-divider">
            {confirmMode === "report" ? (
              <div className="rounded-[10px] bg-amber-50 border border-amber-200 p-4 flex flex-col gap-3">
                <p className="text-[14px] font-medium text-amber-950">
                  Naozaj chcete nahlásiť túto prácu ako dokončenú a vyzvať
                  klienta na potvrdenie?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => executeAction("report")}
                    className="min-h-[40px] px-4 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {actionBusy ? "Odosielam…" : "Áno, nahlásiť ako hotové"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode(null)}
                    className="min-h-[40px] px-4 rounded-[8px] border border-divider bg-light-surface text-[13px] font-medium cursor-pointer"
                  >
                    Zrušiť
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmMode("report")}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer"
              >
                <CheckCircleIcon className="w-4 h-4" />
                <span>Nahlásiť prácu ako hotovú</span>
              </button>
            )}
          </div>
        )}

        {isClient && contract.status === "pending_confirmation" && (
          <div className="pt-2 border-t border-divider flex flex-col gap-3">
            {confirmMode === "confirm" ? (
              <div className="rounded-[10px] bg-emerald-50 border border-emerald-200 p-4 flex flex-col gap-3">
                <p className="text-[14px] font-medium text-emerald-950">
                  Potvrdzujete, že práca bola vykonaná riadne a v dohodnutom
                  rozsahu?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => executeAction("confirm")}
                    className="min-h-[40px] px-4 rounded-[8px] bg-emerald-600 text-white text-[13px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {actionBusy ? "Potvrdzujem…" : "Áno, potvrdiť dokončenie"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode(null)}
                    className="min-h-[40px] px-4 rounded-[8px] border border-divider bg-light-surface text-[13px] font-medium cursor-pointer"
                  >
                    Zrušiť
                  </button>
                </div>
              </div>
            ) : confirmMode === "dispute" ? (
              <div className="rounded-[10px] bg-red-50 border border-red-200 p-4 flex flex-col gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-red-950">
                    Popíšte dôvod reklamácie
                  </span>
                  <textarea
                    rows={3}
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="Napíšte, čo nie je v poriadku alebo čo treba dorobiť…"
                    className="px-3 py-2 rounded-[8px] border border-red-200 bg-white text-[14px] focus:outline-none focus:border-red-400"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => executeAction("dispute")}
                    className="min-h-[40px] px-4 rounded-[8px] bg-red-600 text-white text-[13px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {actionBusy ? "Odosielam…" : "Odoslať reklamáciu"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode(null)}
                    className="min-h-[40px] px-4 rounded-[8px] border border-divider bg-light-surface text-[13px] font-medium cursor-pointer"
                  >
                    Zrušiť
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmMode("confirm")}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer"
                >
                  <CheckCircleIcon className="w-4 h-4" />
                  <span>Potvrdiť dokončenie</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmMode("dispute")}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-[8px] border border-red-200 bg-red-50 text-red-800 text-[14px] font-semibold hover:bg-red-100 cursor-pointer"
                >
                  <AlertCircleIcon className="w-4 h-4" />
                  <span>Nahlásiť problém</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Review Form after completion */}
      {contract.status === "completed" && !hasReviewed && (
        <section className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-4">
          <h2 className="font-display text-[18px] font-bold text-light-on-surface">
            Ohodnoťte spoluprácu
          </h2>
          <form onSubmit={handleSubmitReview} className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Hodnotenie ${star} z 5`}
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <StarIcon
                    filled={star <= rating}
                    className={cn(
                      "w-7 h-7 transition-colors",
                      star <= rating
                        ? "text-craft-amber"
                        : "text-divider hover:text-craft-amber/60",
                    )}
                  />
                </button>
              ))}
              <span className="text-[14px] font-semibold text-light-on-surface ml-2">
                {rating} / 5
              </span>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Krátky komentár k priebehu práce a komunikácii (voliteľné)…"
              className="px-4 py-3 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong resize-y"
            />

            <button
              type="submit"
              disabled={reviewBusy}
              className="w-fit min-h-[44px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              {reviewBusy ? "Odosielam…" : "Odoslať hodnotenie"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
