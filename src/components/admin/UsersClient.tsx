"use client";

import { useState } from "react";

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

export function UsersClient({ initialUsers }: { initialUsers: User[] }) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const filtered = users.filter((u) => {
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
      if (res.ok) {
        alert("Notification sent successfully!");
      } else {
        alert("Failed to send notification.");
      }
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-surface p-4 rounded-2xl border border-border">
        <div className="relative w-full max-w-sm">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">🔍</span>
          <input
            type="text"
            placeholder="Search by name, email, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-border bg-white outline-none focus:border-accent transition-colors text-sm"
          />
        </div>
      </div>

      <div className="bg-white border text-sm border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap">
            <thead className="bg-surface border-b border-border">
              <tr>
                <th className="px-6 py-4 text-left font-bold text-muted uppercase tracking-wider text-[10px]">User</th>
                <th className="px-6 py-4 text-left font-bold text-muted uppercase tracking-wider text-[10px]">Status</th>
                <th className="px-6 py-4 text-left font-bold text-muted uppercase tracking-wider text-[10px]">Pro Member</th>
                <th className="px-6 py-4 text-left font-bold text-muted uppercase tracking-wider text-[10px]">Joined</th>
                <th className="px-6 py-4 text-right font-bold text-muted uppercase tracking-wider text-[10px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-surface/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent font-bold">
                        {user.name?.[0]?.toUpperCase() ?? "U"}
                      </div>
                      <div>
                        <div className="font-bold text-brand">{user.name || "Anonymous User"}</div>
                        <div className="text-xs text-muted mt-0.5">{user.email}</div>
                        <div className="text-[10px] text-muted/60 mt-0.5 font-mono flex items-center gap-1">
                          {user.id.slice(0, 12)}...
                          <button onClick={() => navigator.clipboard.writeText(user.id)} className="w-4 h-4 ml-1 opacity-50 hover:opacity-100" title="Copy ID">📋</button>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {user.isActive ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-success/10 text-success border border-success/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-success"></span> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-danger/10 text-danger border border-danger/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-danger"></span> Suspended
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {user.isPro ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-200">
                        👑 PRO
                      </span>
                    ) : (
                      <span className="text-xs text-muted font-medium">Standard</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-muted font-medium">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2 flex items-center justify-end">
                    {user.isPro && (
                      <button
                        onClick={() => notifyProUnpaid(user.id)}
                        disabled={loadingId === user.id}
                        className="text-[10px] h-8 truncate px-3 bg-danger/5 border border-danger/30 text-danger hover:border-danger hover:bg-danger/10 rounded-lg font-medium transition-colors disabled:opacity-50"
                        title="Notify that next month's PRO payment is unpaid"
                      >
                        ⚠️ Warn Unpaid Pro
                      </button>
                    )}
                    
                    <button
                      onClick={() => togglePro(user.id, user.isPro ?? false)}
                      disabled={loadingId === user.id}
                      className="text-[10px] h-8 truncate px-3 bg-surface border border-border text-brand hover:border-accent hover:text-accent rounded-lg font-medium transition-colors disabled:opacity-50"
                    >
                      {user.isPro ? "Revoke PRO" : "Grant PRO"}
                    </button>

                    <button
                      onClick={() => toggleActive(user.id, user.isActive ?? true)}
                      disabled={loadingId === user.id}
                      className={`text-[10px] h-8 truncate px-3 bg-surface border border-border rounded-lg font-medium transition-colors disabled:opacity-50 ${user.isActive ? "text-danger hover:border-danger hover:bg-danger/10" : "text-success hover:border-success hover:bg-success/10"}`}
                    >
                      {user.isActive ? "Suspend" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
              
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    <div className="text-3xl mb-3">🔍</div>
                    <div className="font-medium text-sm">No users found matching "{search}"</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
