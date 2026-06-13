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

export function MembershipForm({ methods, membershipFee }: { methods: PaymentMethod[]; membershipFee: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState(methods[0]?.platform || "");
  const [status, setStatus] = useState<"idle" | "uploading" | "submitting" | "success" | "error">("idle");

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
      // 1. Upload to Cloudinary
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "receipt");
      
      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) throw new Error("Upload failed");

      // 2. Submit Request
      setStatus("submitting");
      const submitRes = await fetch("/api/membership/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiptUrl: uploadData.url,
          receiptPublicId: uploadData.publicId,
          paymentMethod: selectedMethod,
          amount: membershipFee 
        }),
      });

      if (submitRes.ok) {
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div className="bg-glass border border-border/10 p-8 md:p-12 rounded-[2.5rem] text-center max-w-2xl mx-auto backdrop-blur-md animate-scale-in">
        <div className="text-6xl mb-6">📩</div>
        <h2 className="text-3xl font-black text-main mb-4 tracking-tighter uppercase">Request Sent!</h2>
        <p className="text-muted mb-8 text-lg font-medium leading-relaxed">
          Yaar, relax! Our team is verifying your receipt. You'll be upgraded to <span className="text-accent underline underline-offset-4">Pro Member</span> within 1-2 hours.
        </p>
        <Button variant="secondary" className="h-14 px-10 rounded-2xl font-black">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid lg:grid-cols-[1fr_400px] gap-8 items-start">
        
        {/* Step 1: Payment Methods */}
        <div className="space-y-6">
          <div className="bg-glass border border-border/10 p-8 rounded-[2.5rem] backdrop-blur-sm">
            <h3 className="text-2xl font-black text-main mb-8 flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-accent text-on-accent flex items-center justify-center text-sm font-black">1</span>
              Send Rs. {membershipFee.toLocaleString()}
            </h3>
            
            <div className="space-y-4">
              {methods.map((m, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedMethod(m.platform)}
                  className={cn(
                    "w-full p-6 rounded-3xl border-2 text-left transition-all group relative overflow-hidden",
                    selectedMethod === m.platform 
                      ? "bg-main text-surface border-main shadow-2xl scale-[1.02]" 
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
                        "text-sm font-medium mt-1",
                        selectedMethod === m.platform ? "opacity-60" : "text-muted"
                      )}>
                        {m.accountName}
                      </div>
                    </div>
                    {selectedMethod === m.platform && (
                      <div className="w-8 h-8 rounded-full bg-accent text-on-accent flex items-center justify-center text-xs">
                        ✓
                      </div>
                    )}
                  </div>
                  {selectedMethod === m.platform && (
                    <div className="absolute top-0 right-0 w-32 h-32 bg-accent/20 rounded-full blur-3xl -mr-16 -mt-16" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 2: Upload */}
        <div className="bg-glass border border-border/10 p-8 rounded-[2.5rem] backdrop-blur-sm">
          <h3 className="text-2xl font-black text-main mb-8 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-accent text-on-accent flex items-center justify-center text-sm font-black">2</span>
            Proof
          </h3>

          <div className="space-y-6">
            <div 
              className={cn(
                "relative aspect-[3/4] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden",
                preview ? "border-solid border-border/20" : "border-border/10 hover:border-border/30 cursor-pointer"
              )}
            >
              <input 
                type="file" 
                accept="image/*" 
                className="absolute inset-0 opacity-0 cursor-pointer z-20"
                onChange={onFileChange}
              />
              {preview ? (
                <div className="absolute inset-0 z-10">
                  <img src={preview} alt="Receipt Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <p className="text-white text-xs font-black uppercase tracking-widest">Change Image</p>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6">
                  <div className="text-4xl mb-4 opacity-50">📸</div>
                  <p className="text-main text-sm font-black uppercase tracking-widest mb-2">Upload Screenshot</p>
                  <p className="text-muted text-xs font-medium">Capture the success screen of your transfer.</p>
                </div>
              )}
            </div>

            {status === "error" && (
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-red-400 text-xs font-bold animate-shake">
                Something went wrong. Please try again or contact support.
              </div>
            )}

            <Button
              onClick={handleSubmit}
              disabled={!file || !selectedMethod || status === "uploading" || status === "submitting"}
              variant="primary"
              size="lg"
              fullWidth
              className="h-16 rounded-2xl font-black text-lg transition-transform hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-accent/20"
            >
              {status === "uploading" ? "Uploading..." : 
               status === "submitting" ? "Sending Request..." : 
               "Submit for Approval →"}
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}
