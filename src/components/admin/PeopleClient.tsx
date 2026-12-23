"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Lightbulb,
  Mail,
  Search,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  isPro: boolean | null;
  proExpiresAt: string | Date | null;
  proGrantedAt: string | Date | null;
  coins: number | null;
  createdAt: string | Date | null;
  isActive: boolean | null;
}

interface MembershipRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  receiptUrl: string;
  paymentMethod: string;
  amount: number;
  durationMonths: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string | Date;
}

interface DurationPricing {
  months: number;
  label: string;
  price: number;
  badge?: string;
}

type Tab = "all" | "pending" | "approved" | "warned" | "pricing";

// ── Helpers ──
function getDaysLeft(expiresAt: string | Date | null): number | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function ExpiryBadge({ expiresAt }: { expiresAt: string | Date | null }) {
  const days = getDaysLeft(expiresAt);
  if (days === null) return null;
  if (days < 0) return <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">Expired</span>;
  if (days <= 3) return <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full"><AlertTriangle className="w-3 h-3" /> {days}d left</span>;
  if (days <= 7) return <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full"><Clock className="w-3 h-3" /> {days}d left</span>;
  return <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full"><CheckCircle2 className="w-3 h-3" /> {days}d left</span>;
}

// ── Default pricing ──
const DEFAULT_PRICING: DurationPricing[] = [
  { months: 1, label: "1 Month", price: 999, badge: "" },
  { months: 3, label: "3 Months", price: 2499, badge: "Popular" },
  { months: 6, label: "6 Months", price: 4499, badge: "Save 25%" },
  { months: 12, label: "1 Year", price: 7999, badge: "Best Value" },
];

export function PeopleClient({
  initialUsers,
  initialRequests,
  initialPricing = DEFAULT_PRICING,
}: {
  initialUsers: User[];
  initialRequests: MembershipRequest[];
  initialPricing?: DurationPricing[];
}) {
  const [tab, setTab] = useState<Tab>("all");
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [requests, setRequests] = useState<MembershipRequest[]>(initialRequests);
  const [processingReq, setProcessingReq] = useState<string | null>(null);
  const [warnedUsers, setWarnedUsers] = useState<Set<string>>(new Set());
  const [pricing, setPricing] = useState<DurationPricing[]>(initialPricing);
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingSaved, setPricingSaved] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);

  // ── Filtering ──
  const pendingRequests = requests.filter((r) => r.status === "pending");
  const approvedRequests = requests.filter((r) => r.status === "approved");
  const pendingUserIds = new Set(pendingRequests.map((r) => r.userId));
  const proUsers = users.filter((u) => u.isPro);

  // Users expiring within 7 days
  const expiringUserIds = new Set(
    proUsers
      .filter((u) => {
        const days = getDaysLeft(u.proExpiresAt);
        return days !== null && days <= 7;
      })
      .map((u) => u.id)
  );

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch = !search || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    if (tab === "all") return matchSearch;
    if (tab === "pending") return matchSearch && pendingUserIds.has(u.id);
    if (tab === "approved") return matchSearch && !!u.isPro;
    if (tab === "warned") return matchSearch && (warnedUsers.has(u.id) || expiringUserIds.has(u.id));
    return matchSearch;
  });

  // ── User actions ──
  async function togglePro(userId: string, current: boolean) {
    if (!confirm(`${current ? "Revoke" : "Grant"} PRO status?`)) return;
    setLoadingId(userId);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "togglePro", value: !current }),
      });
      if (res.ok) setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, isPro: !current, proExpiresAt: !current ? null : u.proExpiresAt } : u));
    } finally { setLoadingId(null); }
  }

  async function toggleActive(userId: string, current: boolean) {
    if (!confirm(`${current ? "Suspend" : "Reactivate"} this user?`)) return;
    setLoadingId(userId);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "toggleActive", value: !current }),
      });
      if (res.ok) setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, isActive: !current } : u));
    } finally { setLoadingId(null); }
  }

  async function sendWarnNotification(userId: string, type: "expiring_soon" | "expired") {
    const user = users.find((u) => u.id === userId);
    const days = getDaysLeft(user?.proExpiresAt ?? null);
    const msg = type === "expired"
      ? "Your Pro membership has expired. Please renew to continue enjoying Pro benefits."
      : `Your Pro membership expires in ${days} day${days === 1 ? "" : "s"}. Renew now to avoid interruption.`;

    if (!confirm(`Send renewal reminder to this user?\n\n"${msg}"`)) return;
    setLoadingId(userId);
    try {
      const res = await fetch("/api/users/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, type: "membership_expiring", customMessage: msg }),
      });
      if (res.ok) {
        setWarnedUsers((prev) => new Set([...prev, userId]));
        alert("Renewal reminder sent!");
      }
    } finally { setLoadingId(null); }
  }

  // ── Request actions ──
  async function handleReqAction(id: string, userId: string, action: "approved" | "rejected", durationMonths: number) {
    setProcessingReq(id);
    try {
      const res = await fetch("/api/membership/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: id, userId, action, durationMonths }),
      });
      if (res.ok) {
        setRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: action } : r));
        if (action === "approved") {
          const expiresAt = new Date();
          expiresAt.setMonth(expiresAt.getMonth() + durationMonths);
          setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, isPro: true, proExpiresAt: expiresAt.toISOString(), proGrantedAt: new Date().toISOString() } : u));
        }
      }
    } finally { setProcessingReq(null); }
  }

  // ── Pricing save ──
  async function savePricing() {
    setSavingPricing(true);
    setPricingError(null);
    setPricingSaved(false);
    try {
      const res = await fetch("/api/settings/membership-pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pricing }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setPricingError(err.error || "Failed to save membership pricing");
        return;
      }
      setPricingSaved(true);
      setTimeout(() => setPricingSaved(false), 3000);
    } catch {
      setPricingError("Network error while saving membership pricing");
    } finally {
      setSavingPricing(false);
    }
  }

  const tabs: { key: Tab; label: string; icon: LucideIcon; count?: number }[] = [
    { key: "all", label: "All Users", icon: Users, count: users.length },
    { key: "pending", label: "Pending Requests", icon: Clock, count: pendingRequests.length },
    { key: "approved", label: "Pro Members", icon: Crown, count: proUsers.length },
    { key: "warned", label: "Expiring Soon", icon: AlertTriangle, count: expiringUserIds.size + warnedUsers.size },
    { key: "pricing", label: "Pricing", icon: Banknote },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display font-bold text-xl md:text-2xl text-brand">People Management</h1>
        <p className="text-muted text-xs md:text-sm mt-1">Manage accounts, memberships, and Pro subscriptions.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface border border-border rounded-xl p-1 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${tab === t.key ? "bg-brand text-on-brand shadow-md" : "text-muted hover:text-brand hover:bg-surface"}`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {t.count !== undefined && t.count > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${tab === t.key ? "bg-white/20 text-white" : "bg-accent/10 text-accent"}`}>{t.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search */}
      {tab !== "pricing" && (
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-glass focus:border-accent outline-none text-sm"
          />
        </div>
      )}

      {/* ── PENDING REQUESTS ── */}
      {tab === "pending" && (
        <div className="space-y-4">
          {pendingRequests.length === 0 ? (
            <div className="card py-16 text-center border-dashed border-2">
              <CheckCircle2 className="w-10 h-10 text-success mx-auto mb-3 opacity-60" />
              <h3 className="text-lg font-bold text-brand">All caught up!</h3>
              <p className="text-sm text-muted">No pending membership requests.</p>
            </div>
          ) : pendingRequests.map((req) => (
            <RequestCard key={req.id} req={req} processingReq={processingReq} onAction={handleReqAction} />
          ))}
        </div>
      )}

      {/* ── PRICING TAB ── */}
      {tab === "pricing" && (
        <div className="card p-5 md:p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-sm font-bold text-brand flex items-center gap-1.5"><Banknote className="w-4 h-4 text-accent" /> Membership Pricing</h3>
              <p className="text-xs text-muted mt-1">Set prices for each duration. These appear on the /membership page.</p>
            </div>
            <button onClick={savePricing} disabled={savingPricing}
              className={`px-5 py-2 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-1.5 ${pricingSaved ? "bg-success text-white" : "bg-brand text-on-brand hover:opacity-90"} disabled:opacity-50`}
            >
              {pricingSaved ? <><Check className="w-4 h-4" /> Saved!</> : savingPricing ? "Saving…" : "Save Pricing"}
            </button>
          </div>

          {pricingError && (
            <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-xs font-semibold text-danger flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{pricingError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pricing.map((opt, i) => (
              <div key={opt.months} className="bg-glass border border-border/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-brand">{opt.label}</span>
                  <span className="text-[10px] text-muted font-mono">{opt.months} month{opt.months > 1 ? "s" : ""}</span>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-1">Price (Rs.)</label>
                  <input
                    type="number" min={1} value={opt.price}
                    onChange={(e) => setPricing((prev) => prev.map((p, idx) => idx === i ? { ...p, price: Number(e.target.value) } : p))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-surface text-sm font-bold text-brand focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-1">Badge (optional)</label>
                  <input
                    type="text" value={opt.badge ?? ""} placeholder="e.g. Popular, Save 25%"
                    onChange={(e) => setPricing((prev) => prev.map((p, idx) => idx === i ? { ...p, badge: e.target.value } : p))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-surface text-sm text-brand focus:border-accent outline-none"
                  />
                </div>
                <div className="text-[10px] text-muted">Per month: Rs. {Math.round(opt.price / opt.months).toLocaleString()}</div>
              </div>
            ))}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 font-medium flex items-center gap-2">
            <Lightbulb className="w-4 h-4 shrink-0" />
            <span>Custom duration pricing on /membership is auto-calculated based on the <strong>1 Month</strong> price × number of months.</span>
          </div>
        </div>
      )}

      {/* ── USERS TABLE (all / approved / warned) ── */}
      {(tab === "all" || tab === "approved" || tab === "warned") && (
        <div className="card p-0 overflow-hidden border border-border shadow-sm">
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Status</th>
                  <th>Membership</th>
                  <th>Expiry</th>
                  <th>Coins</th>
                  <th>Joined</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-muted"><Search className="w-6 h-6 mx-auto mb-2 opacity-60" /><div className="text-sm">No users found</div></td></tr>
                ) : filteredUsers.map((user) => {
                  const days = getDaysLeft(user.proExpiresAt);
                  const isExpiring = days !== null && days <= 7;
                  const isExpired = days !== null && days < 0;
                  const isWarnedManually = warnedUsers.has(user.id);

                  return (
                    <tr key={user.id} className={`hover:bg-surface/50 ${isExpiring ? "bg-amber-50/20" : ""}`}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center text-brand font-bold shrink-0 text-sm">
                            {user.name?.[0]?.toUpperCase() ?? "U"}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-brand truncate">{user.name || "Anonymous"}</div>
                            <div className="text-xs text-muted truncate">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${user.isActive ? "bg-success/10 text-success border-success/20" : "bg-danger/10 text-danger border-danger/20"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? "bg-success" : "bg-danger"}`} />
                          {user.isActive ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td>
                        {user.isPro
                          ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200"><Crown className="w-3 h-3" /> PRO</span>
                          : <span className="text-xs text-muted">Standard</span>}
                      </td>
                      <td>
                        {user.isPro ? (
                          <div className="space-y-1">
                            <ExpiryBadge expiresAt={user.proExpiresAt} />
                            {user.proExpiresAt && (
                              <div className="text-[10px] text-muted">{new Date(user.proExpiresAt).toLocaleDateString()}</div>
                            )}
                            {user.proGrantedAt && (
                              <div className="text-[10px] text-muted/60">Since {new Date(user.proGrantedAt).toLocaleDateString()}</div>
                            )}
                          </div>
                        ) : <span className="text-xs text-muted">—</span>}
                      </td>
                      <td><span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600"><Coins className="w-3.5 h-3.5" /> {user.coins ?? 0}</span></td>
                      <td className="text-xs text-muted whitespace-nowrap">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}</td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {user.isPro && (isExpiring || isExpired || isWarnedManually) && (
                            <button onClick={() => sendWarnNotification(user.id, isExpired ? "expired" : "expiring_soon")} disabled={loadingId === user.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {isWarnedManually ? <><Mail className="w-3 h-3" /> Reminded</> : <><AlertTriangle className="w-3 h-3" /> Remind</>}
                            </button>
                          )}
                          {user.isPro && !isExpiring && !isExpired && !isWarnedManually && (
                            <button onClick={() => sendWarnNotification(user.id, "expiring_soon")} disabled={loadingId === user.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-bold bg-surface text-muted hover:text-amber-600 border border-border rounded-lg transition-colors disabled:opacity-50"
                            >
                              <Mail className="w-3 h-3" /> Remind
                            </button>
                          )}
                          <button onClick={() => togglePro(user.id, user.isPro ?? false)} disabled={loadingId === user.id}
                            className="px-2.5 py-1.5 text-[10px] font-bold bg-surface border border-border text-brand hover:border-accent hover:text-accent rounded-lg transition-colors disabled:opacity-50"
                          >
                            {user.isPro ? "Revoke PRO" : "Grant PRO"}
                          </button>
                          <button onClick={() => toggleActive(user.id, user.isActive ?? true)} disabled={loadingId === user.id}
                            className={`px-2.5 py-1.5 text-[10px] border font-bold rounded-lg transition-colors disabled:opacity-50 border-border bg-surface ${user.isActive ? "text-danger hover:border-danger hover:bg-danger/5" : "text-success hover:border-success hover:bg-success/5"}`}
                          >
                            {user.isActive ? "Suspend" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Approved requests list under Pro tab */}
      {tab === "approved" && approvedRequests.length > 0 && (
        <div className="space-y-3 mt-4">
          <h3 className="font-bold text-sm text-brand flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Approved Requests History</h3>
          {approvedRequests.map((req) => (
            <RequestCard key={req.id} req={req} processingReq={processingReq} onAction={handleReqAction} readOnly />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Request Card ──
function RequestCard({ req, processingReq, onAction, readOnly = false }: {
  req: MembershipRequest;
  processingReq: string | null;
  onAction: (id: string, userId: string, action: "approved" | "rejected", durationMonths: number) => void;
  readOnly?: boolean;
}) {
  const statusColors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-600 border-amber-200",
    approved: "bg-green-50 text-green-600 border-green-200",
    rejected: "bg-red-50 text-red-600 border-red-200",
  };

  return (
    <div className="card p-4 md:p-5 flex flex-col md:flex-row gap-4 items-start hover:shadow-md transition-shadow">
      <div className="relative w-full md:w-32 aspect-[3/4] rounded-xl overflow-hidden border border-border bg-surface shrink-0 group shadow-sm cursor-zoom-in"
        onClick={() => window.open(req.receiptUrl, "_blank")}
      >
        <Image src={req.receiptUrl} alt="Receipt" fill className="object-cover transition-transform group-hover:scale-105" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
          <span className="text-white text-[10px] font-bold uppercase tracking-widest">View Full</span>
        </div>
      </div>
      <div className="flex-1 space-y-3 min-w-0 w-full">
        <div className="flex justify-between items-start gap-3 flex-wrap">
          <div>
            <h3 className="text-base font-bold text-brand">{req.userName}</h3>
            <p className="text-xs text-muted">{req.userEmail}</p>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border shrink-0 ${statusColors[req.status]}`}>{req.status}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-surface p-3 rounded-xl border border-border">
          <div><p className="text-[10px] font-bold text-muted uppercase mb-0.5">Method</p><p className="text-sm font-semibold text-brand">{req.paymentMethod}</p></div>
          <div><p className="text-[10px] font-bold text-muted uppercase mb-0.5">Amount</p><p className="text-sm font-semibold text-brand">Rs. {req.amount.toLocaleString()}</p></div>
          <div>
            <p className="text-[10px] font-bold text-muted uppercase mb-0.5">Duration</p>
            <p className="text-sm font-semibold text-brand">{req.durationMonths} month{req.durationMonths > 1 ? "s" : ""}</p>
          </div>
          <div><p className="text-[10px] font-bold text-muted uppercase mb-0.5">Date</p><p className="text-xs text-brand">{new Date(req.createdAt).toLocaleDateString()}</p></div>
        </div>
        {req.status === "pending" && !readOnly && (
          <div className="flex gap-2 pt-1">
            <button onClick={() => onAction(req.id, req.userId, "approved", req.durationMonths)} disabled={processingReq === req.id}
              className="px-6 py-2 bg-success text-white text-xs font-bold rounded-lg hover:opacity-90 disabled:opacity-50 transition-all inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Approve &amp; Activate Pro
            </button>
            <button onClick={() => onAction(req.id, req.userId, "rejected", req.durationMonths)} disabled={processingReq === req.id}
              className="px-6 py-2 bg-surface border border-danger text-danger text-xs font-bold rounded-lg hover:bg-danger/5 disabled:opacity-50 transition-all inline-flex items-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" /> Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
}