"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface PaymentMethod {
  platform: string;
  accountNumber: string;
  accountName: string;
}

const DURATION_OPTIONS = [
  { label: "1 Month", value: 1, price: 1, badge: "" },
  { label: "3 Months", value: 3, price: 2.5, badge: "Popular" },
  { label: "6 Months", value: 6, price: 4.5, badge: "Save 25%" },
  { label: "1 Year", value: 12, price: 8, badge: "Best Value" },
];

export function MembershipForm({ methods, membershipFee }: { methods: PaymentMethod[]; membershipFee: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState(methods[0]?.platform || "");
  const [selectedDuration, setSelectedDuration] = useState(DURATION_OPTIONS[0]);
  const [status, setStatus] = useState<"idle" | "uploading" | "submitting" | "success" | "error">("idle");

  // Calculate price based on duration multiplier
  const totalPrice = Math.round(membershipFee * selectedDuration.price);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setPreview(URL.createObjectURL(f));
    }
  };

  const handleSubmit = async () => {
    if (!file || !selectedMethod) return;
    setStatus("uploading");

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "receipt");

      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error("Upload failed");

      setStatus("submitting");
      const submitRes = await fetch("/api/membership/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiptUrl: uploadData.url,
          receiptPublicId: uploadData.publicId,
          paymentMethod: selectedMethod,
          amount: totalPrice,
          durationMonths: selectedDuration.value, // 0 = lifetime
        }),
      });

      if (submitRes.ok) {
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div className="bg-glass border border-border/10 p-8 md:p-12 rounded-[2.5rem] text-center max-w-2xl mx-auto backdrop-blur-md">
        <div className="text-6xl mb-6">📩</div>
        <h2 className="text-3xl font-black text-main mb-4 tracking-tighter uppercase">Request Sent!</h2>
        <p className="text-muted mb-3 text-lg font-medium leading-relaxed">
          Our team is verifying your receipt. You'll be upgraded to{" "}
          <span className="text-accent font-bold">Pro Member</span> within 1-2 hours.
        </p>
        {selectedDuration.value > 0 ? (
          <p className="text-sm text-muted mb-8">
            ⏳ Your membership will be active for{" "}
            <strong className="text-main">{selectedDuration.label}</strong> and automatically revoked after that.
          </p>
        ) : (
          <p className="text-sm text-muted mb-8">
            ♾️ Your <strong className="text-main">Lifetime</strong> membership never expires.
          </p>
        )}
        <Button variant="secondary" className="h-14 px-10 rounded-2xl font-black">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 lg:gap-8 items-start">

        {/* Left: Duration + Payment Methods */}
        <div className="space-y-6">

          {/* Step 0: Choose Duration */}
          <div className="bg-glass border border-border/10 p-6 sm:p-8 rounded-[2rem] backdrop-blur-sm">
            <h3 className="text-xl font-black text-main mb-6 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-accent text-on-accent flex items-center justify-center text-sm font-black shrink-0">1</span>
              Choose Duration
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {DURATION_OPTIONS.map((opt) => {
                const price = Math.round(membershipFee * opt.price);
                return (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedDuration(opt)}
                    className={cn(
                      "relative p-4 rounded-2xl border-2 text-left transition-all group",
                      selectedDuration.value === opt.value
                        ? "border-accent bg-accent/5 shadow-lg scale-[1.02]"
                        : "border-border/10 bg-glass/30 hover:border-accent/30"
                    )}
                  >
                    {opt.badge && (
                      <span className="absolute -top-2 -right-2 bg-accent text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-md">
                        {opt.badge}
                      </span>
                    )}
                    <div className="font-black text-main text-sm mb-1">{opt.label}</div>
                    <div className="font-bold text-accent text-base">Rs. {price.toLocaleString()}</div>
                    {opt.value === 0 && (
                      <div className="text-[10px] text-muted mt-1 font-medium">Never expires</div>
                    )}
                    {opt.value > 0 && (
                      <div className="text-[10px] text-muted mt-1 font-medium">
                        Rs. {Math.round(price / opt.value).toLocaleString()}/mo
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Auto-revoke notice */}
            {selectedDuration.value > 0 && (
              <div className="mt-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <span className="text-lg shrink-0">⏳</span>
                <p className="text-xs text-amber-800 font-medium">
                  Your Pro membership will be <strong>automatically revoked</strong> after{" "}
                  <strong>{selectedDuration.label}</strong>. You'll receive a reminder before it expires.
                </p>
              </div>
            )}
          </div>

          {/* Step 1: Payment Methods */}
          <div className="bg-glass border border-border/10 p-6 sm:p-8 rounded-[2rem] backdrop-blur-sm">
            <h3 className="text-xl font-black text-main mb-6 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-accent text-on-accent flex items-center justify-center text-sm font-black shrink-0">2</span>
              Send Rs. {totalPrice.toLocaleString()}
            </h3>

            <div className="space-y-3">
              {methods.length === 0 && (
                <p className="text-sm text-muted text-center py-4">No payment methods configured yet. Contact admin.</p>
              )}
              {methods.map((m, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedMethod(m.platform)}
                  className={cn(
                    "w-full p-5 rounded-2xl border-2 text-left transition-all relative overflow-hidden",
                    selectedMethod === m.platform
                      ? "bg-main text-surface border-main shadow-2xl scale-[1.01]"
                      : "bg-glass border-border/5 text-main hover:border-accent/30"
                  )}
                >
                  <div className="flex justify-between items-center relative z-10">
                    <div>
                      <span className={cn(
                        "text-[10px] font-black uppercase tracking-widest mb-1 block",
                        selectedMethod === m.platform ? "opacity-40" : "text-muted"
                      )}>
                        {m.platform}
                      </span>
                      <div className="text-xl font-black">{m.accountNumber}</div>
                      <div className={cn(
                        "text-sm font-medium mt-0.5",
                        selectedMethod === m.platform ? "opacity-60" : "text-muted"
                      )}>
                        {m.accountName}
                      </div>
                    </div>
                    {selectedMethod === m.platform && (
                      <div className="w-8 h-8 rounded-full bg-accent text-on-accent flex items-center justify-center text-xs font-bold">✓</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Upload proof */}
        <div className="bg-glass border border-border/10 p-6 sm:p-8 rounded-[2rem] backdrop-blur-sm lg:sticky lg:top-24">
          <h3 className="text-xl font-black text-main mb-6 flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-accent text-on-accent flex items-center justify-center text-sm font-black shrink-0">3</span>
            Upload Proof
          </h3>

          {/* Summary */}
          <div className="bg-surface border border-border rounded-2xl p-4 mb-5 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted font-medium">Duration</span>
              <span className="font-black text-main">{selectedDuration.label}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted font-medium">Method</span>
              <span className="font-black text-main">{selectedMethod || "—"}</span>
            </div>
            <div className="flex justify-between text-sm border-t border-border pt-2 mt-2">
              <span className="text-muted font-bold">Total</span>
              <span className="font-black text-accent text-base">Rs. {totalPrice.toLocaleString()}</span>
            </div>
          </div>

          {/* File upload */}
          <div className="space-y-4">
            <div className={cn(
              "relative aspect-[4/3] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden",
              preview ? "border-solid border-border/20" : "border-border/10 hover:border-border/30 cursor-pointer"
            )}>
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer z-20"
                onChange={onFileChange}
              />
              {preview ? (
                <div className="absolute inset-0 z-10">
                  <img src={preview} alt="Receipt Preview" className="w-full h-full object-contain" />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <p className="text-white text-xs font-black uppercase tracking-widest bg-black/50 px-3 py-1 rounded-full">Change</p>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 pointer-events-none">
                  <div className="text-4xl mb-3 opacity-40">📸</div>
                  <p className="text-main text-sm font-bold">Upload Screenshot</p>
                  <p className="text-muted text-xs mt-1">Capture the success screen of your transfer</p>
                </div>
              )}
            </div>

            {status === "error" && (
              <div className="bg-red-50 border border-red-200 p-3 rounded-xl text-red-600 text-xs font-bold">
                Something went wrong. Please try again or contact support.
              </div>
            )}

            <Button
              onClick={handleSubmit}
              disabled={!file || !selectedMethod || status === "uploading" || status === "submitting"}
              variant="primary"
              size="lg"
              fullWidth
              className="h-14 rounded-2xl font-black text-base shadow-xl shadow-accent/20"
            >
              {status === "uploading"
                ? "Uploading..."
                : status === "submitting"
                  ? "Sending Request..."
                  : "Submit for Approval →"}
            </Button>
            <p className="text-center text-xs text-muted">Activated within 1-2 hours after payment verification</p>
          </div>
        </div>
      </div>
    </div>
  );
}