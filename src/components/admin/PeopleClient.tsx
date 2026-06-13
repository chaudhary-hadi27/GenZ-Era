"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/Button";

interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  isPro: boolean | null;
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
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

type Tab = "users" | "requests";

export function PeopleClient({ 
  initialUsers, 
  initialRequests 
}: { 
  initialUsers: User[]; 
  initialRequests: MembershipRequest[];
}) {
  const [tab, setTab] = useState<Tab>("users");

  // Users State
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Requests State
  const [requests, setRequests] = useState<MembershipRequest[]>(initialRequests);
  const [processingReq, setProcessingReq] = useState<string | null>(null);

  /* ─── User Actions ─── */
  const filteredUsers = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.id.includes(q);
  });

  async function togglePro(userId: string, current: boolean) {
    if (!confirm(`Are you sure you want to ${current ? "remove" : "grant"} PRO status for this user?`)) return;
    setLoadingId(userId);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "togglePro", value: !current })
      });
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, isPro: !current } : u));
      }
    } finally {
      setLoadingId(null);
    }
  }

  async function toggleActive(userId: string, current: boolean) {
    if (!confirm(`Are you sure you want to ${current ? "SUSPEND" : "REACTIVATE"} this user's account?`)) return;
    setLoadingId(userId);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "toggleActive", value: !current })
      });
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, isActive: !current } : u));
      }
    } finally {
      setLoadingId(null);
    }
  }

  async function notifyProUnpaid(userId: string) {
    if (!confirm("Send 'Pro Unpaid' warning notification to this user? They will be informed their PRO membership is at risk.")) return;
    setLoadingId(userId);
    try {
      const res = await fetch("/api/users/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, type: "pro_unpaid" })
      });
      if (res.ok) alert("Notification sent successfully!");
      else alert("Failed to send notification.");
    } finally {
      setLoadingId(null);
    }
  }

  /* ─── Request Actions ─── */
  async function handleReqAction(id: string, userId: string, action: "approved" | "rejected") {
    setProcessingReq(id);
    try {
      const res = await fetch("/api/membership/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: id, userId, action }),
      });
      if (res.ok) {
        setRequests(prev => prev.map(r => r.id === id ? { ...r, status: action } : r));
      }
    } finally {
      setProcessingReq(null);
    }
  }

  const pendingCount = requests.filter(r => r.status === "pending").length;

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand tracking-tight">People Management</h1>
          <p className="text-muted text-xs md:text-sm mt-1">Manage accounts, suspend users, and handle Pro subscriptions.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface border border-border rounded-xl p-1 overflow-x-auto w-fit">
        <button
          onClick={() => setTab("users")}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            tab === "users" ? "bg-brand text-on-brand shadow-md" : "text-muted hover:text-brand hover:bg-surface"
          }`}
        >
          <span>👥</span><span>All Users</span>
        </button>
        <button
          onClick={() => setTab("requests")}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            tab === "requests" ? "bg-brand text-on-brand shadow-md" : "text-muted hover:text-brand hover:bg-surface"
          }`}
        >
          <span>💎</span><span>Member Requests</span>
          {pendingCount > 0 && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              tab === "requests" ? "bg-white/20 text-white" : "bg-accent/10 text-accent"
            }`}>
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {/* ─── Users Tab ─── */}
      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex gap-4 items-center bg-surface p-3 rounded-xl border border-border">
            <div className="relative w-full max-w-sm">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-sm">🔍</span>
              <input
                type="text"
                placeholder="Search by name, email, or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-glass focus:border-accent outline-none text-sm transition-colors"
              />
            </div>
          </div>

          <div className="card p-0 overflow-hidden border border-border shadow-sm">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Status</th>
                    <th>Pro Member</th>
                    <th>Joined</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-muted">
                        <div className="text-2xl mb-2">🔍</div>
                        <div className="text-sm">No users found</div>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-surface/50">
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center text-brand font-bold shrink-0 shadow-sm">
                              {user.name?.[0]?.toUpperCase() ?? "U"}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-brand truncate">{user.name || "Anonymous User"}</div>
                              <div className="text-xs text-muted truncate">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            user.isActive ? "bg-success/10 text-success border-success/20 border" : "bg-danger/10 text-danger border-danger/20 border"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? "bg-success" : "bg-danger"}`}></span> 
                            {user.isActive ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td>
                          {(() => {
                            if (user.isPro) {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">
                                  👑 PRO
                                </span>
                              );
                            }
                            const userRequests = requests.filter(r => r.userId === user.id);
                            if (userRequests.length > 0) {
                              const latest = [...userRequests].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
                              if (latest.status === "pending") {
                                return (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50/50 text-amber-600/80 border border-amber-200/50">
                                    ⏳ Pending Request
                                  </span>
                                );
                              } else if (latest.status === "rejected") {
                                return (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">
                                    ❌ Request Rejected
                                  </span>
                                );
                              }
                            }
                            return (
                              <span className="text-xs text-muted font-medium">Standard</span>
                            );
                          })()}
                        </td>
                        <td className="text-xs text-muted font-medium whitespace-nowrap">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
                        </td>
                        <td className="text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            {user.isPro && (
                              <button
                                onClick={() => notifyProUnpaid(user.id)}
                                disabled={loadingId === user.id}
                                className="px-3 py-1.5 text-[10px] font-bold bg-danger/5 text-danger rounded-lg hover:bg-danger/10 transition-colors disabled:opacity-50"
                                title="Warn Unpaid Pro"
                              >
                                ⚠️ Warn
                              </button>
                            )}
                            <button
                              onClick={() => togglePro(user.id, user.isPro ?? false)}
                              disabled={loadingId === user.id}
                              className="px-3 py-1.5 text-[10px] font-bold bg-surface border border-border text-brand hover:border-accent hover:text-accent rounded-lg transition-colors disabled:opacity-50"
                            >
                              {user.isPro ? "Revoke PRO" : "Grant PRO"}
                            </button>
                            <button
                              onClick={() => toggleActive(user.id, user.isActive ?? true)}
                              disabled={loadingId === user.id}
                              className={`px-3 py-1.5 text-[10px] border font-bold rounded-lg transition-colors disabled:opacity-50 border-border bg-surface ${
                                user.isActive ? "text-danger hover:border-danger hover:bg-danger/5" : "text-success hover:border-success hover:bg-success/5"
                              }`}
                            >
                              {user.isActive ? "Suspend" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── Requests Tab ─── */}
      {tab === "requests" && (
        <div className="grid gap-4">
          {requests.map((req) => (
            <div key={req.id} className="card p-5 flex flex-col md:flex-row gap-6 items-start hover:shadow-md transition-shadow">
              <div className="relative w-full md:w-40 aspect-[3/4] rounded-xl overflow-hidden border border-border bg-surface shrink-0 group shadow-sm">
                <Image 
                  src={req.receiptUrl} 
                  alt="Receipt" 
                  fill 
                  className="object-cover transition-transform group-hover:scale-110 cursor-zoom-in"
                  onClick={() => window.open(req.receiptUrl, '_blank')}
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                  <span className="text-white text-[10px] font-bold uppercase tracking-widest">View Full</span>
                </div>
              </div>

              <div className="flex-1 space-y-4 min-w-0 w-full">
                <div className="flex justify-between items-start gap-4">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-brand truncate">{req.userName}</h3>
                    <p className="text-xs text-muted truncate">{req.userEmail}</p>
                  </div>
                  <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 border ${
                    req.status === "pending" ? "bg-amber-50 text-amber-600 border-amber-200" :
                    req.status === "approved" ? "bg-green-50 text-green-600 border-green-200" :
                    "bg-red-50 text-red-600 border-red-200"
                  }`}>
                    {req.status}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 bg-surface p-3 rounded-xl border border-border">
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-wider mb-0.5">Method</p>
                    <p className="text-sm font-semibold text-brand">{req.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-wider mb-0.5">Amount</p>
                    <p className="text-sm font-semibold text-brand">Rs. {req.amount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-wider mb-0.5">Date</p>
                    <p className="text-xs text-brand truncate">{new Date(req.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                {req.status === "pending" && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={processingReq === req.id}
                      onClick={() => handleReqAction(req.id, req.userId, "approved")}
                      className="px-6 rounded-lg text-xs"
                    >
                      Accept & Make Pro
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={processingReq === req.id}
                      onClick={() => handleReqAction(req.id, req.userId, "rejected")}
                      className="px-6 rounded-lg text-xs text-danger hover:bg-danger/10 border-danger/20"
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {requests.length === 0 && (
            <div className="card py-16 text-center border-dashed border-2">
              <div className="text-4xl mb-4 opacity-50">🙌</div>
              <h3 className="text-lg font-bold text-brand mb-1">All caught up!</h3>
              <p className="text-sm text-muted">No pending membership requests to review.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
