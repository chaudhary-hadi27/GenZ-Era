"use client";

import { useEffect, useState } from "react";

interface SurveyResponse {
  id: string;
  selections: string[];
  createdAt: string;
  userName: string | null;
  userEmail: string | null;
}

export default function AdminFeedbackPage() {
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/survey")
      .then((r) => r.json())
      .then((data) => {
        setResponses(data.responses || []);
        setCounts(data.selectionCounts || {});
        setTotal(data.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sortedCounts = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const maxCount = sortedCounts[0]?.[1] || 1;

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="text-muted animate-pulse text-sm">Loading feedback data…</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display font-bold text-2xl text-brand">💬 Customer Feedback</h1>
        <p className="text-muted text-sm mt-1">
          Responses from the &quot;Help Us Serve You Better&quot; survey · {total} total responses
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Popular Categories Chart */}
        <div className="card">
          <h2 className="font-bold text-base text-brand mb-4">📊 Most Requested Categories</h2>
          {sortedCounts.length === 0 ? (
            <p className="text-sm text-muted">No responses yet.</p>
          ) : (
            <div className="space-y-3">
              {sortedCounts.map(([category, count]) => (
                <div key={category} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-semibold truncate">{category}</span>
                      <span className="text-xs font-bold text-accent shrink-0 ml-2">
                        {count} votes
                      </span>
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
          <h2 className="font-bold text-base text-brand mb-4">📈 Feedback Stats</h2>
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

      {/* Recent Responses Table */}
      <div className="card">
        <h2 className="font-bold text-base text-brand mb-4">🕐 Recent Responses</h2>
        {responses.length === 0 ? (
          <p className="text-sm text-muted py-4 text-center">No survey responses yet. They will appear here once customers submit feedback.</p>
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
  );
}
