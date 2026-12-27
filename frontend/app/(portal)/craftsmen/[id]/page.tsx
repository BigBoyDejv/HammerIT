"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDateSk, getInitials } from "@/lib/constants";
import {
  craftsmanService,
  type CraftsmanWithProfile,
} from "@/lib/services/craftsmanService";
import {
  reviewService,
  type ReviewWithReviewer,
} from "@/lib/services/reviewService";
import {
  ArrowLeftIcon,
  MessageSquareIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StarIcon,
} from "../../../components/Icons";
import { usePortal } from "../../../components/PortalShell";

export default function CraftsmanProfilePage() {
  const params = useParams<{ id: string }>();
  const craftsmanId = params.id;
  const { userId } = usePortal();

  const [craftsman, setCraftsman] = useState<CraftsmanWithProfile | null>(null);
  const [reviews, setReviews] = useState<ReviewWithReviewer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!craftsmanId) return;
    void Promise.all([
      craftsmanService.getCraftsmanById(craftsmanId),
      reviewService.getReviewsForCraftsman(craftsmanId),
    ])
      .then(([profileData, reviewsData]) => {
        setCraftsman(profileData);
        setReviews(reviewsData);
      })
      .catch((err) => console.error("Error loading craftsman:", err))
      .finally(() => setLoading(false));
  }, [craftsmanId]);

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="h-64 rounded-[12px] bg-light-surface border border-divider animate-pulse" />
      </div>
    );
  }

  if (!craftsman) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-[15px] font-semibold">Profil majstra nebol nájdený.</p>
        <Link
          href="/craftsmen"
          className="text-[13px] font-semibold text-craft-amber hover:underline mt-2 inline-block"
        >
          Späť na zoznam majstrov
        </Link>
      </div>
    );
  }

  const isMe = craftsman.user_id === userId;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <Link
        href="/craftsmen"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-light-on-surface-variant hover:text-light-on-surface w-fit"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>Späť na majstrov</span>
      </Link>

      <section className="rounded-[12px] bg-light-surface border border-divider p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {craftsman.user?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={craftsman.user.avatar_url}
                alt={craftsman.user.full_name}
                className="w-16 h-16 rounded-full object-cover border border-divider shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-carbon-steel text-craft-amber font-display font-bold text-[20px] flex items-center justify-center shrink-0">
                {getInitials(craftsman.user?.full_name)}
              </div>
            )}

            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-[22px] sm:text-[26px] font-bold text-light-on-surface">
                  {craftsman.user?.full_name || "Remeselník"}
                </h1>
                {(craftsman.verified || craftsman.user?.is_verified) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                    <ShieldCheckIcon className="w-3.5 h-3.5" />
                    Overený
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-light-on-surface-variant mt-1">
                <span className="inline-flex items-center gap-1 font-semibold text-light-on-surface">
                  <StarIcon filled className="w-4 h-4 text-craft-amber" />
                  {(craftsman.rating_avg ?? 0).toFixed(1)}
                </span>
                <span>{reviews.length} hodnotení</span>
                <span>· {craftsman.total_jobs ?? 0} dokončených zákaziek</span>
              </div>
            </div>
          </div>

          {!isMe && (
            <Link
              href={`/messages?user=${craftsman.user_id}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 shrink-0"
            >
              <MessageSquareIcon className="w-4 h-4" />
              <span>Napísať správu</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-divider">
          <div className="rounded-[10px] bg-light-surface-container border border-divider p-3.5">
            <p className="text-[12px] text-light-on-surface-variant">
              Hodinová sadzba
            </p>
            <p className="font-display text-[18px] font-bold text-light-on-surface">
              {craftsman.hourly_rate
                ? `${Math.round(craftsman.hourly_rate)} €/hod`
                : "Dohodou"}
            </p>
          </div>
          <div className="rounded-[10px] bg-light-surface-container border border-divider p-3.5">
            <p className="text-[12px] text-light-on-surface-variant">Výjazd</p>
            <p className="font-display text-[18px] font-bold text-light-on-surface">
              {craftsman.transport_rate
                ? `${Math.round(craftsman.transport_rate)} €`
                : "Dohodou"}
            </p>
          </div>
          <div className="rounded-[10px] bg-light-surface-container border border-divider p-3.5">
            <p className="text-[12px] text-light-on-surface-variant">Skúsenosti</p>
            <p className="font-display text-[18px] font-bold text-light-on-surface">
              {craftsman.years_experience ?? 0} rokov
            </p>
          </div>
        </div>

        {craftsman.specialization?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {craftsman.specialization.map((spec) => (
              <span
                key={spec}
                className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-semibold"
              >
                {spec}
              </span>
            ))}
          </div>
        )}

        {craftsman.user?.bio && (
          <p className="text-[14px] leading-[22px] text-light-on-surface-variant whitespace-pre-line">
            {craftsman.user.bio}
          </p>
        )}

        {craftsman.user?.phone && (
          <p className="text-[13px] font-medium text-light-on-surface inline-flex items-center gap-2">
            <PhoneIcon className="w-4 h-4 text-craft-amber" />
            <span>{craftsman.user.phone}</span>
          </p>
        )}
      </section>

      {/* Reviews */}
      <section className="rounded-[12px] bg-light-surface border border-divider overflow-hidden">
        <div className="px-5 py-4 border-b border-divider">
          <h2 className="font-display text-[18px] font-bold text-light-on-surface">
            Hodnotenia zákazníkov ({reviews.length})
          </h2>
        </div>

        {reviews.length === 0 ? (
          <div className="p-8 text-center text-[14px] text-light-on-surface-variant">
            Tento majster zatiaľ nemá žiadne hodnotenia.
          </div>
        ) : (
          <ul className="divide-y divide-divider">
            {reviews.map((review) => (
              <li key={review.id} className="p-5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-light-on-surface">
                    {review.reviewer?.full_name || "Zákazník"}
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant">
                    {formatDateSk(review.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 text-craft-amber">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <StarIcon
                      key={star}
                      filled={star <= review.rating}
                      className="w-4 h-4"
                    />
                  ))}
                </div>
                {review.comment && (
                  <p className="text-[14px] text-light-on-surface-variant">
                    {review.comment}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
