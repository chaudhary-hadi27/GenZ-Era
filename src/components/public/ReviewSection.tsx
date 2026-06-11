"use client";

import { useState } from "react";
import Image from "next/image";
import { StarRating } from "@/components/ui/StarRating";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

interface ReviewRow {
  review: {
    id: string;
    rating: number;
    title: string | null;
    comment: string | null;
    imageUrl?: string | null;
    createdAt: Date;
    isFeatured: boolean;
  };
  userName: string | null;
  userImage: string | null;
}

interface Props {
  productId: string;
  initialReviews: ReviewRow[];
  averageRating: number;
  reviewCount: number;
}

export function ReviewSection({
  productId,
  initialReviews,
  averageRating,
  reviewCount,
}: Props) {
  const [reviews, setReviews] = useState(initialReviews);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [filter, setFilter] = useState<number | null>(null);
  const [reviewImage, setReviewImage] = useState<File | null>(null);
  const [reviewImagePreview, setReviewImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const displayed = filter
    ? reviews.filter((r) => r.review.rating === filter)
    : reviews;

  // Rating distribution
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.review.rating === star).length,
  }));

  async function submit() {
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      let imageUrl: string | undefined;
      let imagePublicId: string | undefined;

      if (reviewImage) {
        setUploadingImage(true);
        const fd = new FormData();
        fd.append("file", reviewImage);
        fd.append("type", "review");
        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        if (uploadRes.ok) {
          const data = await uploadRes.json();
          imageUrl = data.url;
          imagePublicId = data.publicId;
        }
        setUploadingImage(false);
      }

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, comment, guestName: name, imageUrl, imagePublicId }),
      });
      if (res.ok) {
        const fakeId = "temp-" + Date.now();
        const newReview: ReviewRow = {
          review: {
            id: fakeId,
            rating,
            title: null,
            comment,
            imageUrl: reviewImagePreview,
            createdAt: new Date(),
            isFeatured: false,
          },
          userName: name.trim() || null,
          userImage: null,
        };
        setReviews([newReview, ...reviews]);
        setSubmitted(true);
        setShowForm(false);
        setReviewImage(null);
        setReviewImagePreview(null);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-12 border-t border-border pt-10">
      <div className="flex flex-wrap items-start justify-between gap-6 mb-8">
        <div>
          <h2 className="font-display font-bold text-xl text-brand mb-4">
            Customer Reviews
          </h2>
        </div>

        <Button
          onClick={() => setShowForm((s) => !s)}
          variant={showForm ? "secondary" : "primary"}
          size="md"
        >
          {showForm ? "Cancel" : "✍️ Write a Review"}
        </Button>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-8 items-start">
        {/* Sticky review summary on desktop */}
        <div className="lg:sticky lg:top-24 space-y-4">
          <div className="card p-5">
            <div className="text-center mb-4">
              <div className="font-display font-extrabold text-5xl text-brand">
                {averageRating.toFixed(1)}
              </div>
              <StarRating rating={averageRating} count={reviewCount} size="md" />
              <p className="text-xs text-muted mt-1">{reviewCount} verified reviews</p>
            </div>
            {/* Distribution bars */}
            <div className="space-y-1.5">
              {dist.map(({ star, count }) => {
                const pct = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
                return (
                  <button
                    key={star}
                    onClick={() => setFilter(filter === star ? null : star)}
                    className={`flex items-center gap-2 w-full hover:opacity-80 transition-opacity ${filter === star ? 'opacity-100' : ''}`}
                  >
                    <span className="text-xs text-muted w-3">{star}</span>
                    <span className="text-yellow-400 text-xs">★</span>
                    <div className="flex-1 progress-bar h-2">
                      <div className="progress-fill h-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-muted w-5">{count}</span>
                  </button>
                );
              })}
            </div>
            {filter && (
              <button
                onClick={() => setFilter(null)}
                className="mt-3 w-full text-center text-xs text-accent hover:underline font-semibold"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>

        {/* Review content area */}
        <div>

      {/* Submit form */}
      {showForm && !submitted && (
        <div className="card mb-6 animate-slide-up">
          <h3 className="font-bold text-base text-brand mb-4">Your Review</h3>

          {/* Star picker */}
          <div className="flex gap-1 mb-4">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => setRating(s)}
                className={`text-3xl transition-transform hover:scale-110 ${
                  s <= rating ? "text-yellow-400" : "text-gray-200"
                }`}
              >
                ★
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Your name (optional for guests)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input mb-3"
          />
          <textarea
            placeholder="Share your honest experience with this product…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="textarea mb-3"
            rows={4}
          />
          <div className="mt-4">
            <label className="label text-sm mb-2 block">📷 Add Photo (optional)</label>
            <div className="relative w-full aspect-[3/1] rounded-xl border-2 border-dashed border-border/50 hover:border-accent/50 flex flex-col items-center justify-center overflow-hidden bg-surface cursor-pointer transition-colors group">
              <input 
                type="file" 
                accept="image/*" 
                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setReviewImage(f);
                    setReviewImagePreview(URL.createObjectURL(f));
                  }
                }}
              />
              {reviewImagePreview ? (
                <div className="absolute inset-0">
                  <img src={reviewImagePreview} alt="Preview" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-xs font-bold bg-black/50 px-3 py-1 rounded-full">Change</span>
                  </div>
                </div>
              ) : (
                <div className="text-center p-4">
                  <span className="text-2xl mb-1 block opacity-50">📷</span>
                  <span className="text-xs font-bold text-muted">Add a photo</span>
                </div>
              )}
            </div>
          </div>
          <Button
            onClick={submit}
            loading={submitting || uploadingImage}
            disabled={!comment.trim()}
            variant="primary"
            className="mt-4"
          >
            {uploadingImage ? "Uploading Photo…" : "Submit Review"}
          </Button>
        </div>
      )}

      {submitted && (
        <div className="bg-success/8 border border-success/20 rounded-xl p-4 mb-6 text-sm font-semibold text-success animate-scale-in">
          ✅ Thank you for your review!
        </div>
      )}

      {/* Review list */}
      {displayed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="text-4xl mb-3">📝</div>
          <p className="text-muted text-sm font-medium">
            {filter ? `No ${filter}-star reviews yet.` : "No reviews yet. Be the first to share your experience!"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {displayed.map((row) => (
            <div key={row.review.id} className="card-sm space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  {row.userImage ? (
                    <Image
                      src={row.userImage}
                      alt={row.userName ?? "Reviewer"}
                      width={32}
                      height={32}
                      className="rounded-full border border-border"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-accent/10 text-accent flex items-center justify-center font-bold text-sm">
                      {(row.userName ?? "G").charAt(0)}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold">
                      {row.userName ?? "Anonymous"}
                    </div>
                    <div className="text-[10px] text-success font-semibold">
                      ✓ Verified
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <StarRating rating={row.review.rating} showCount={false} />
                  <div className="text-[10px] text-muted mt-0.5">
                    {formatDate(row.review.createdAt)}
                  </div>
                </div>
              </div>
              {row.review.title && (
                <p className="text-sm font-bold text-text">{row.review.title}</p>
              )}
              {row.review.comment && (
                <p className="text-sm text-muted leading-relaxed">
                  {row.review.comment}
                </p>
              )}
              {row.review.imageUrl && (
                <div className="mt-2 rounded-xl overflow-hidden border border-border max-w-[200px]">
                  <img src={row.review.imageUrl} alt="Review" className="w-full h-auto object-cover" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
