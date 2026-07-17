"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface PaymentMethod {
  platform: string;
  accountNumber: string;
  accountName: string;
}

interface DurationPricing {
  months: number;
  label: string;
  price: number;
  badge?: string;
}

interface MembershipFormProps {
  methods: PaymentMethod[];
  pricingOptions: DurationPricing[];
}

export function MembershipForm({ methods, pricingOptions = [] }: MembershipFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState(methods[0]?.platform || "");
  const [selectedDuration, setSelectedDuration] = useState<DurationPricing | null>(pricingOptions?.[0] ?? null); const [customMonths, setCustomMonths] = useState<number>(1);
  const [useCustom, setUseCustom] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "submitting" | "success" | "error">("idle");

  const oneMonthPrice = pricingOptions.find((p) => p.months === 1)?.price ?? 999;
  const customPrice = Math.round(oneMonthPrice * customMonths);

  const activeDuration = useCustom
    ? { months: customMonths, label: `${customMonths} Month${customMonths > 1 ? "s" : ""}`, price: customPrice }
    : selectedDuration;

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) { setFile(f); setPreview(URL.createObjectURL(f)); }
  };

  const handleSubmit = async () => {
    if (!file || !selectedMethod || !activeDuration) return;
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
          amount: activeDuration.price,
          durationMonths: activeDuration.months,
        }),
      });
      if (submitRes.ok) setStatus("success");
      else setStatus("error");
    } catch { setStatus("error"); }
  };

  if (status === "success") {
    return (
      <div className="bg-glass border border-border/10 p-8 md:p-12 rounded-[2.5rem] text-center max-w-2xl mx-auto">
        <div className="text-6xl mb-6">📩</div>
        <h2 className="text-3xl font-black text-main mb-4 tracking-tighter uppercase">Request Sent!</h2>
        <p className="text-muted text-base font-medium leading-relaxed mb-6">
          Our team will verify your payment and activate your{" "}
          <span className="text-accent font-bold">Pro membership</span> within 1–2 hours.
        </p>
        <a href="/" className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-accent text-white font-black text-sm">
          Back to Home
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 lg:gap-8 items-start">
        {/* Left */}
        <div className="space-y-6">
          {/* Step 1: Duration */}
          <div className="bg-glass border border-border/10 p-6 sm:p-8 rounded-[2rem]">
            <h3 className="text-xl font-black text-main mb-6 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center text-sm font-black shrink-0">1</span>
              Choose Duration
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {pricingOptions.map((opt) => (
                <button
                  key={opt.months}
                  onClick={() => { setSelectedDuration(opt); setUseCustom(false); }}
                  className={cn(
                    "relative p-4 rounded-2xl border-2 text-left transition-all",
                    !useCustom && selectedDuration?.months === opt.months
                      ? "border-accent bg-accent/5 shadow-lg scale-[1.02]"
                      : "border-border/10 bg-glass/30 hover:border-accent/30"
                  )}
                >
                  {opt.badge && (
                    <span className="absolute -top-2 -right-2 bg-accent text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase shadow-md">
                      {opt.badge}
                    </span>
                  )}
                  <div className="font-black text-main text-sm mb-1">{opt.label}</div>
                  <div className="font-bold text-accent text-base">Rs. {opt.price.toLocaleString()}</div>
                  <div className="text-[10px] text-muted mt-1">Rs. {Math.round(opt.price / opt.months).toLocaleString()}/mo</div>
                </button>
              ))}
            </div>
            {/* Custom */}
            <div className={cn("p-4 rounded-2xl border-2 transition-all", useCustom ? "border-accent bg-accent/5" : "border-border/10 bg-glass/30")}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-black text-main">Custom Duration</span>
                <button
                  onClick={() => setUseCustom(!useCustom)}
                  className={cn("relative w-10 h-5 rounded-full border-2 transition-all", useCustom ? "bg-accent border-accent" : "bg-border border-border")}
                >
                  <span className={cn("absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow-sm transition-transform", useCustom ? "translate-x-5" : "translate-x-0")} />
                </button>
              </div>
              {useCustom && (
                <div className="flex items-center gap-3">
                  <input
                    type="number" min={1} max={120} value={customMonths}
                    onChange={(e) => setCustomMonths(Math.max(1, Number(e.target.value)))}
                    className="w-24 px-3 py-2 rounded-xl border border-border bg-surface text-sm font-bold text-main text-center focus:border-accent outline-none"
                  />
                  <span className="text-sm font-medium text-muted">months</span>
                  <span className="ml-auto font-black text-accent text-base">Rs. {customPrice.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Payment */}
          <div className="bg-glass border border-border/10 p-6 sm:p-8 rounded-[2rem]">
            <h3 className="text-xl font-black text-main mb-6 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center text-sm font-black shrink-0">2</span>
              Send — Rs. {activeDuration?.price.toLocaleString() ?? "—"}
            </h3>
            <div className="space-y-3">
              {methods.map((m, i) => (
                <button key={i} onClick={() => setSelectedMethod(m.platform)}
                  className={cn("w-full p-5 rounded-2xl border-2 text-left transition-all",
                    selectedMethod === m.platform ? "bg-main text-surface border-main shadow-xl" : "bg-glass border-border/10 hover:border-accent/30"
                  )}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <span className={cn("text-[10px] font-black uppercase tracking-widest mb-1 block", selectedMethod === m.platform ? "opacity-40" : "text-muted")}>{m.platform}</span>
                      <div className="text-xl font-black">{m.accountNumber}</div>
                      <div className={cn("text-sm font-medium mt-0.5", selectedMethod === m.platform ? "opacity-60" : "text-muted")}>{m.accountName}</div>
                    </div>
                    {selectedMethod === m.platform && <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center text-xs font-bold">✓</div>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Upload */}
        <div className="bg-glass border border-border/10 p-6 sm:p-8 rounded-[2rem] lg:sticky lg:top-24">
          <h3 className="text-xl font-black text-main mb-6 flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-accent text-white flex items-center justify-center text-sm font-black shrink-0">3</span>
            Upload Payment Proof
          </h3>
          <div className="bg-surface border border-border rounded-2xl p-4 mb-5 space-y-2">
            <div className="flex justify-between text-sm"><span className="text-muted">Duration</span><span className="font-black text-main">{activeDuration?.label ?? "—"}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Via</span><span className="font-black text-main">{selectedMethod || "—"}</span></div>
            <div className="flex justify-between text-sm border-t border-border pt-2"><span className="text-muted font-bold">Total</span><span className="font-black text-accent text-base">Rs. {activeDuration?.price.toLocaleString() ?? "—"}</span></div>
          </div>
          <div className={cn("relative rounded-2xl border-2 border-dashed overflow-hidden mb-4 aspect-[4/3]", preview ? "border-solid border-border/20" : "border-border/10 hover:border-accent/40 cursor-pointer")}>
            <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-20" onChange={onFileChange} />
            {preview ? (
              <div className="absolute inset-0 z-10">
                <img src={preview} alt="Receipt" className="w-full h-full object-contain" />
                <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                  <p className="text-white text-xs font-black uppercase tracking-widest bg-black/50 px-3 py-1 rounded-full">Change</p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
                <div className="text-4xl mb-3 opacity-30">📸</div>
                <p className="text-main text-sm font-bold">Upload Screenshot</p>
                <p className="text-muted text-xs mt-1 leading-snug">Screenshot of the successful transfer from your banking app</p>
              </div>
            )}
          </div>
          {status === "error" && <div className="mb-4 bg-red-50 border border-red-200 p-3 rounded-xl text-red-600 text-xs font-bold">Something went wrong. Please try again.</div>}
          <button
            onClick={handleSubmit}
            disabled={!file || !selectedMethod || !activeDuration || status === "uploading" || status === "submitting"}
            className="w-full h-14 rounded-2xl bg-accent text-white font-black text-base shadow-xl shadow-accent/20 hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {status === "uploading" ? "Uploading…" : status === "submitting" ? "Submitting…" : "Submit for Approval →"}
          </button>
          <p className="text-center text-xs text-muted mt-3">Activated within 1–2 hours after payment verification</p>
        </div>
      </div>
    </div>
  );
}