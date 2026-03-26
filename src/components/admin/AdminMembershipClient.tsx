"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import Image from "next/image";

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

export function AdminMembershipClient({ initialRequests }: { initialRequests: MembershipRequest[] }) {
  const [requests, setRequests] = useState(initialRequests);
  const [processing, setProcessing] = useState<string | null>(null);

  async function handleAction(id: string, userId: string, action: "approved" | "rejected") {
    setProcessing(id);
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
      setProcessing(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        {requests.map((req) => (
          <div key={req.id} className="bg-white rounded-3xl p-6 border border-border shadow-sm flex flex-col md:flex-row gap-6 items-start">
            <div className="relative w-full md:w-48 aspect-[3/4] rounded-2xl overflow-hidden border border-border bg-surface shrink-0 group">
              <Image 
                src={req.receiptUrl} 
                alt="Receipt" 
                fill 
                className="object-cover transition-transform group-hover:scale-110 cursor-zoom-in"
                onClick={() => window.open(req.receiptUrl, '_blank')}
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                <span className="text-white text-xs font-bold uppercase tracking-widest">View Full</span>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-black text-brand">{req.userName}</h3>
                  <p className="text-sm text-brand/50 font-medium">{req.userEmail}</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                  req.status === "pending" ? "bg-amber-100 text-amber-600" :
                  req.status === "approved" ? "bg-green-100 text-green-600" :
                  "bg-red-100 text-red-600"
                }`}>
                  {req.status}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-[10px] font-black text-brand/30 uppercase tracking-[0.2em] mb-1">Method</p>
                  <p className="text-sm font-bold text-brand">{req.paymentMethod}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-brand/30 uppercase tracking-[0.2em] mb-1">Amount</p>
                  <p className="text-sm font-bold text-brand">Rs. {req.amount}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-brand/30 uppercase tracking-[0.2em] mb-1">Date</p>
                  <p className="text-sm font-bold text-brand">{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(req.createdAt))}</p>
                </div>
              </div>

              {req.status === "pending" && (
                <div className="flex gap-3 pt-4 border-t border-brand/5">
                  <Button
                    variant="primary"
                    size="sm"
                    loading={processing === req.id}
                    onClick={() => handleAction(req.id, req.userId, "approved")}
                    className="h-11 px-8 rounded-xl"
                  >
                    Accept & Make Pro
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={processing === req.id}
                    onClick={() => handleAction(req.id, req.userId, "rejected")}
                    className="h-11 px-8 rounded-xl border-red-100 text-red-500 hover:bg-red-50"
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}

        {requests.length === 0 && (
          <div className="py-20 text-center bg-white rounded-[3rem] border-2 border-dashed border-brand/5">
            <div className="text-4xl mb-4">🙌</div>
            <h3 className="text-lg font-black text-brand">All caught up!</h3>
            <p className="text-sm text-brand/50">No pending membership requests to review.</p>
          </div>
        )}
      </div>
    </div>
  );
}
