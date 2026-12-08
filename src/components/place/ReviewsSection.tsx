"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { apiClient } from "@/lib/api-client";
import { ACTIVITIES } from "@/lib/constants";
import type { Place, Review } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface ReviewsSectionProps {
  place: Place;
}

export function ReviewsSection({ place }: ReviewsSectionProps) {
  const authUser = useAppStore((s) => s.authUser);
  const profileName = useAppStore((s) => s.profile.name);
  const applyUpdatedPlace = useAppStore((s) => s.applyUpdatedPlace);
  const toast = useToast((s) => s.show);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [visitType, setVisitType] = useState("Kerja / WFC");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .getReviews(place.id)
      .then((list) => {
        if (active) {
          setReviews(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [place.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) {
      toast("Tulis ulasan minimal 3 karakter", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.createReview(place.id, {
        rating,
        comment: comment.trim(),
        visitType,
        userName: authUser?.name || profileName || "Pengunjung CocokIn",
      });
      setReviews((prev) => [res.review, ...prev]);
      applyUpdatedPlace(res.place);
      setComment("");
      setRating(5);
      toast("Ulasan berhasil diterbitkan ✓", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengirim ulasan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      const res = await apiClient.deleteReview(place.id, reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (res.place) applyUpdatedPlace(res.place);
      toast("Ulasan dihapus", "default");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menghapus ulasan", "error");
    }
  };

  return (
    <section aria-label="Ulasan Pengunjung" className="card space-y-4">
      <div className="row border-b border-[#2E2E33] pb-3">
        <div>
          <h2 className="disp text-[28px]">Ulasan Pengunjung</h2>
          <p className="text-xs text-[#9A9AA2] mt-0.5">
            {place.reviewCount > 0
              ? `★ ${place.rating.toFixed(1)} dari ${place.reviewCount.toLocaleString("id-ID")} ulasan`
              : "Jadilah yang pertama memberi ulasan"}
          </p>
        </div>
        <span className="mpill mono" style={{ background: "var(--ice)", color: "var(--ink)" }}>
          {reviews.length} Terbaru
        </span>
      </div>

      {/* Add Review Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[22px] bg-[#2E2E33] p-4 space-y-3"
      >
        <div className="row">
          <span className="text-xs font-bold text-white truncate">
            Beri Rating ({authUser ? authUser.name : profileName})
          </span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p p-1"
                aria-label={`Beri ${star} bintang`}
              >
                <Icon
                  name="star"
                  size={18}
                  filled={star <= rating}
                  className={star <= rating ? "text-[#FFD154]" : "text-[#9A9AA2] opacity-40"}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="chips">
          {ACTIVITIES.slice(0, 6).map((act) => (
            <button
              key={act.value}
              type="button"
              onClick={() => setVisitType(act.label)}
              className={cn(
                "chip p !py-1.5 !px-3 text-[11px]",
                visitType === act.label
                  ? "on c"
                  : "!bg-[#212124] !text-[#9A9AA2]"
              )}
            >
              {act.label}
            </button>
          ))}
        </div>

        <div className="cin !bg-[#212124] !mt-1">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            aria-label="Tulis ulasan pengalamanmu"
            placeholder="Bagikan pengalaman suasana, colokan, atau menu..."
          />
          <button
            type="submit"
            disabled={submitting || comment.trim().length < 3}
            className="send p disabled:opacity-40"
            aria-label="Kirim ulasan"
          >
            <Icon name="send" size={16} />
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-center text-xs text-[#9A9AA2] py-3">Memuat ulasan...</p>
      ) : reviews.length === 0 ? (
        <p className="text-center text-xs text-[#9A9AA2] py-3">
          Belum ada ulasan tertulis untuk tempat ini.
        </p>
      ) : (
        <div className="space-y-2.5">
          {reviews.map((rev) => {
            const canDelete =
              authUser && (authUser.role === "admin" || authUser.id === rev.userId);
            return (
              <div
                key={rev.id}
                className="rounded-[22px] bg-[#2E2E33] p-3.5 space-y-2"
              >
                <div className="row">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden bg-[#212124] shrink-0">
                      <SmartImage
                        src={rev.userAvatar}
                        alt={rev.userName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{rev.userName}</p>
                      <p className="text-[11px] text-[#9A9AA2]">
                        {rev.visitType ? `${rev.visitType} · ` : ""}
                        {timeAgo(rev.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="mpill mono" style={{ background: "var(--yellow)", color: "var(--ink)" }}>
                      ★ {rev.rating}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev.id)}
                        className="orb dark p"
                        style={{ width: 32, height: 32 }}
                        aria-label="Hapus ulasan"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-white/90 leading-relaxed">{rev.comment}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
