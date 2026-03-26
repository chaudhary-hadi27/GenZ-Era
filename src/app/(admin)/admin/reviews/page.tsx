"use client";

import { useState, useEffect } from "react";

interface Review {
  id: string;
  productId: string;
  userId: string | null;
  guestName: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  isApproved: boolean;
  isFeatured: boolean;
  createdAt: string;
}

interface ProductInfo {
  id: string;
  name: string;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved">("all");
  const [actioning, setActioning] = useState<string | null>(null);

  useEffect(() => {
    loadReviews();
  }, []);

  async function loadReviews() {
    setLoading(true);
    try {
      // Fetch all products to get their reviews
      const productsRes = await fetch("/api/products?limit=200");
      const productsData = await productsRes.json();
      const productList: ProductInfo[] = productsData.products || [];
      
      const productMap: Record<string, string> = {};
      productList.forEach((p) => { productMap[p.id] = p.name; });
      setProducts(productMap);

      // Fetch reviews per product
      const allReviews: Review[] = [];
      for (const p of productList) {
        const res = await fetch(`/api/reviews?productId=${p.id}`);
        const data = await res.json();
        if (data.reviews) {
          // Admin endpoint returns flat review objects
          const reviewRows = data.reviews.map((r: any) => r.review || r);
          allReviews.push(...reviewRows);
        }
      }
      
      // Sort by most recent
      allReviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviews(allReviews);
    } catch (e) {
      console.error("Failed to load reviews:", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleAction(reviewId: string, action: "approve" | "reject") {
    setActioning(reviewId);
    try {
      const res = await fetch("/api/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, action }),
      });
      if (res.ok) {
        if (action === "approve") {
          setReviews((prev) => prev.map((r) => r.id === reviewId ? { ...r, isApproved: true } : r));
        } else {
          setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        }
      }
    } finally {
      setActioning(null);
    }
  }

  const displayed = filter === "all"
    ? reviews
    : filter === "pending"
    ? reviews.filter((r) => !r.isApproved)
    : reviews.filter((r) => r.isApproved);

  const pendingCount = reviews.filter((r) => !r.isApproved).length;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand">⭐ Review Management</h1>
          <p className="text-muted text-sm mt-1">
            {pendingCount > 0
              ? `${pendingCount} review${pendingCount === 1 ? "" : "s"} pending approval`
              : "All reviews are approved"}
          </p>
        </div>
        <button onClick={loadReviews} className="btn-secondary text-sm px-4 py-2">
          🔄 Refresh
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
        {(["all", "pending", "approved"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              filter === f
                ? "bg-brand text-on-primary shadow-md"
                : "bg-glass border border-border text-muted hover:text-main"
            }`}
          >
            {f === "pending" ? `Pending (${pendingCount})` : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card text-center py-20">
          <div className="text-4xl mb-4 animate-spin inline-block">⏳</div>
          <p className="text-muted text-sm">Loading reviews…</p>
        </div>
      ) : displayed.length === 0 ? (
        <div className="card text-center py-20 border-dashed border-2">
          <div className="text-5xl mb-4 opacity-50">⭐</div>
          <h3 className="font-bold text-xl text-main mb-2">No reviews found</h3>
          <p className="text-muted text-sm">
            {filter === "pending" ? "No pending reviews to moderate." : "No reviews yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((review) => (
            <div key={review.id} className="card flex flex-col sm:flex-row gap-4 sm:items-start">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span key={s} className={`text-sm ${s <= review.rating ? "text-yellow-400" : "text-gray-300"}`}>★</span>
                    ))}
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    review.isApproved
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    {review.isApproved ? "Approved" : "Pending"}
                  </span>
                </div>

                <p className="text-sm font-semibold text-main mb-1">
                  {review.comment || "(No comment)"}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span>📦 {products[review.productId] || "Unknown Product"}</span>
                  <span>👤 {review.guestName || "Registered User"}</span>
                  <span suppressHydrationWarning>
                    📅 {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 shrink-0">
                {!review.isApproved && (
                  <button
                    onClick={() => handleAction(review.id, "approve")}
                    disabled={actioning === review.id}
                    className="px-3 py-1.5 text-xs font-bold bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
                  >
                    {actioning === review.id ? "..." : "✅ Approve"}
                  </button>
                )}
                <button
                  onClick={() => handleAction(review.id, "reject")}
                  disabled={actioning === review.id}
                  className="px-3 py-1.5 text-xs font-bold bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50"
                >
                  {actioning === review.id ? "..." : "🗑️ Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
