"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  Mail,
  Package,
  RefreshCw,
  Star,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";

/* ─── Types ─── */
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

interface SurveyResponse {
  id: string;
  selections: string[];
  createdAt: string;
  userName: string | null;
  userEmail: string | null;
}

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  isRead?: boolean;
  createdAt: string;
  userOrderCount: number;
}

type Tab = "reviews" | "survey" | "messages";

export default function CustomerVoicePage() {
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window !== "undefined") {
      const t = new URLSearchParams(window.location.search).get("tab");
      if (t === "reviews" || t === "survey" || t === "messages") return t;
    }
    return "reviews";
  });

  // Review state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Record<string, string>>({});
  const [reviewFilter, setReviewFilter] = useState<"all" | "pending" | "approved">(() => {
    if (typeof window !== "undefined") {
      const f = new URLSearchParams(window.location.search).get("filter");
      if (f === "all" || f === "pending" || f === "approved") return f;
    }
    return "all";
  });
  const [actioning, setActioning] = useState<string | null>(null);

  // Survey state
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);

  // Messages state
  const [messages, setMessages] = useState<ContactMessage[]>([]);

  const [loading, setLoading] = useState(true);
  const [markingRead, setMarkingRead] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  async function markMessagesRead(messageId?: string) {
    setMarkingRead(true);
    try {
      const res = await fetch("/api/contact", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(messageId ? { messageId } : { markAllRead: true }),
      });
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            !messageId || m.id === messageId ? { ...m, isRead: true } : m
          )
        );
      }
    } finally {
      setMarkingRead(false);
    }
  }

  async function loadAll() {
    setLoading(true);
    try {
      const [surveyRes, reviewsRes] = await Promise.all([
        fetch("/api/survey"),
        fetch("/api/reviews?all=true&limit=200"),
      ]);
      const surveyData = await surveyRes.json();
      setResponses(surveyData.responses || []);
      setCounts(surveyData.selectionCounts || {});
      setTotal(surveyData.total || 0);
      setMessages(surveyData.contactMessages || []);

      const reviewsData = await reviewsRes.json();
      const reviewRows: Array<Review & { productName?: string | null }> = reviewsData.reviews || [];
      const productMap: Record<string, string> = {};
      for (const r of reviewRows) {
        if (r.productId && r.productName) {
          productMap[r.productId] = r.productName;
        }
      }
      setProducts(productMap);
      setReviews(reviewRows);
    } catch (e) {
      console.error("Failed to load customer voice data:", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleReviewAction(reviewId: string, action: "approve" | "reject") {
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

  const displayedReviews = reviewFilter === "all"
    ? reviews
    : reviewFilter === "pending"
    ? reviews.filter((r) => !r.isApproved)
    : reviews.filter((r) => r.isApproved);

  const pendingCount = reviews.filter((r) => !r.isApproved).length;
  const unreadMessagesCount = messages.filter((m) => m.isRead === false).length;
  const sortedCounts = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const maxCount = sortedCounts[0]?.[1] || 1;

  const tabs: { key: Tab; label: string; badge?: string; icon: typeof Star }[] = [
    { key: "reviews", label: "Reviews", badge: pendingCount > 0 ? String(pendingCount) : undefined, icon: Star },
    { key: "survey", label: "Survey", badge: total > 0 ? String(total) : undefined, icon: BarChart3 },
    { key: "messages", label: "Messages", badge: unreadMessagesCount > 0 ? String(unreadMessagesCount) : undefined, icon: Mail },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand">Customer Voice</h1>
          <p className="text-muted text-xs md:text-sm mt-1">Reviews, feedback surveys, and direct messages — all in one place</p>
        </div>
        <button onClick={loadAll} className="btn-secondary text-sm px-4 py-2 inline-flex items-center gap-1.5">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface border border-border rounded-xl p-1 mb-6 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                tab === t.key
                  ? "bg-brand text-on-brand shadow-md"
                  : "text-muted hover:text-brand hover:bg-surface"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {t.badge && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  tab === t.key ? "bg-white/20 text-white" : "bg-accent/10 text-accent"
                }`}>
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="card text-center py-20">
          <Loader2 className="w-8 h-8 mx-auto mb-3 animate-spin text-accent" />
          <p className="text-muted text-sm">Loading data…</p>
        </div>
      ) : (
        <>
          {/* ─── Reviews Tab ─── */}
          {tab === "reviews" && (
            <div className="space-y-4">
              {/* Sub-filters */}
              <div className="flex gap-2 mb-4">
                {(["all", "pending", "approved"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setReviewFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      reviewFilter === f
                        ? "bg-accent text-white shadow-sm"
                        : "bg-surface border border-border text-muted hover:text-brand"
                    }`}
                  >
                    {f === "pending" ? `Pending (${pendingCount})` : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>

              {displayedReviews.length === 0 ? (
                <div className="card text-center py-16 border-dashed border-2">
                  <div className="text-4xl mb-3 opacity-50">⭐</div>
                  <h3 className="font-bold text-lg text-brand mb-1">No reviews found</h3>
                  <p className="text-muted text-sm">
                    {reviewFilter === "pending" ? "No pending reviews to moderate." : "No reviews yet."}
                  </p>
                </div>
              ) : (
                displayedReviews.map((review) => (
                  <div key={review.id} className="card flex flex-col sm:flex-row gap-4 sm:items-start hover:shadow-md transition-shadow">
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
                      <p className="text-sm font-semibold text-brand mb-1">{review.comment || "(No comment)"}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><Package className="w-3.5 h-3.5" /> {products[review.productId] || "Unknown Product"}</span>
                        <span className="inline-flex items-center gap-1"><User className="w-3.5 h-3.5" /> {review.guestName || "Registered User"}</span>
                        <span suppressHydrationWarning className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {new Date(review.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {!review.isApproved && (
                        <button
                          onClick={() => handleReviewAction(review.id, "approve")}
                          disabled={actioning === review.id}
                          className="px-3 py-1.5 text-xs font-bold bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {actioning === review.id ? "..." : "Approve"}
                        </button>
                      )}
                      <button
                        onClick={() => handleReviewAction(review.id, "reject")}
                        disabled={actioning === review.id}
                        className="px-3 py-1.5 text-xs font-bold bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {actioning === review.id ? "..." : "Delete"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ─── Survey Tab ─── */}
          {tab === "survey" && (
            <div className="space-y-6">
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Chart */}
                <div className="card">
                  <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-accent" /> Most Requested Categories</h2>
                  {sortedCounts.length === 0 ? (
                    <p className="text-sm text-muted">No responses yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {sortedCounts.map(([category, count]) => (
                        <div key={category} className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-semibold truncate">{category}</span>
                              <span className="text-xs font-bold text-accent shrink-0 ml-2">{count} votes</span>
                            </div>
                            <div className="h-2 rounded-full bg-surface overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-accent to-orange-400 transition-all duration-500"
                                style={{ width: `${(count / maxCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="card">
                  <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-accent" /> Feedback Stats</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-surface rounded-xl p-4 text-center">
                      <div className="font-display font-bold text-3xl text-brand">{total}</div>
                      <div className="text-xs text-muted mt-1">Total Responses</div>
                    </div>
                    <div className="bg-surface rounded-xl p-4 text-center">
                      <div className="font-display font-bold text-3xl text-accent">{sortedCounts.length}</div>
                      <div className="text-xs text-muted mt-1">Unique Categories</div>
                    </div>
                    <div className="bg-surface rounded-xl p-4 text-center">
                      <div className="font-display font-bold text-3xl text-success">
                        {responses.filter((r) => r.userName).length}
                      </div>
                      <div className="text-xs text-muted mt-1">Logged-in Users</div>
                    </div>
                    <div className="bg-surface rounded-xl p-4 text-center">
                      <div className="font-display font-bold text-3xl text-gold">
                        {responses.filter((r) => !r.userName).length}
                      </div>
                      <div className="text-xs text-muted mt-1">Anonymous</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Responses */}
              <div className="card">
                <h2 className="font-bold text-base text-brand mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-accent" /> Recent Responses</h2>
                {responses.length === 0 ? (
                  <p className="text-sm text-muted py-4 text-center">No survey responses yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">User</th>
                          <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Selections</th>
                          <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {responses.map((r) => (
                          <tr key={r.id} className="border-b border-border/50 hover:bg-surface/50 transition-colors">
                            <td className="py-3 px-3">
                              {r.userName ? (
                                <div>
                                  <div className="font-semibold text-text">{r.userName}</div>
                                  <div className="text-xs text-muted">{r.userEmail}</div>
                                </div>
                              ) : (
                                <span className="text-muted text-xs">Anonymous</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap gap-1">
                                {(r.selections as string[]).map((s, i) => (
                                  <span key={i} className="inline-flex text-[11px] font-semibold bg-accent/10 text-accent px-2 py-0.5 rounded-full border border-accent/20">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                              {new Date(r.createdAt).toLocaleDateString("en-PK", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── Messages Tab ─── */}
          {tab === "messages" && (
            <div className="card">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="font-bold text-base text-brand flex items-center gap-2">
                  <Mail className="w-4 h-4 text-accent" /> Direct Messages
                </h2>
                {unreadMessagesCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markMessagesRead()}
                    disabled={markingRead}
                    className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                  >
                    <CheckCheck className="w-3.5 h-3.5 text-success" />
                    {markingRead ? "Updating…" : `Mark all read (${unreadMessagesCount})`}
                  </button>
                )}
              </div>
              {messages.length === 0 ? (
                <p className="text-sm text-muted py-4 text-center">No messages received yet via the Contact Us form.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider min-w-[150px]">Sender</th>
                        <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">History</th>
                        <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider min-w-[200px]">Message</th>
                        <th className="text-left py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Date</th>
                        <th className="text-right py-2.5 px-3 text-xs font-bold text-muted uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((m) => (
                        <tr key={m.id} className={`border-b border-border/50 hover:bg-surface/50 transition-colors ${m.isRead === false ? "bg-accent/5" : ""}`}>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-text">{m.name}</div>
                            <div className="text-xs text-muted">
                              <a href={`mailto:${m.email}`} className="hover:text-accent hover:underline">{m.email}</a>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            {m.userOrderCount > 0 ? (
                              <span className="inline-flex text-[11px] font-bold bg-success/10 text-success px-2 py-0.5 rounded-full border border-success/20">
                                {m.userOrderCount} Orders
                              </span>
                            ) : (
                              <span className="text-xs text-muted">New visitor</span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            {m.subject && <div className="font-semibold text-xs mb-0.5 text-brand">{m.subject}</div>}
                            <div className="text-sm text-muted whitespace-pre-wrap">{m.message}</div>
                          </td>
                          <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                            {new Date(m.createdAt).toLocaleDateString("en-PK", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                            })}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            {m.isRead === false ? (
                              <button
                                type="button"
                                onClick={() => markMessagesRead(m.id)}
                                disabled={markingRead}
                                className="text-xs font-bold text-accent hover:underline inline-flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Mark read
                              </button>
                            ) : (
                              <span className="text-xs text-muted inline-flex items-center gap-1">
                                <CheckCheck className="w-3.5 h-3.5 text-success" />
                                Read
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
