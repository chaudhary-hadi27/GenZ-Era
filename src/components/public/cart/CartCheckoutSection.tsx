"use client";

import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { formatPrice } from "@/lib/utils";

const PROVINCES = [
  "Punjab",
  "Sindh",
  "KPK",
  "Balochistan",
  "Islamabad (ICT)",
  "AJK",
  "Gilgit-Baltistan",
];

export interface ShippingAddress {
  name: string;
  phone: string;
  address: string;
  city: string;
  province: string;
}

export interface PaymentCredential {
  platform: string;
  accountNumber: string;
  accountName: string;
}

interface CartCheckoutSectionProps {
  addr: ShippingAddress;
  onAddrChange: (key: keyof ShippingAddress, value: string) => void;
  payment: string;
  onPaymentChange: (payment: string) => void;
  paymentCredentials?: PaymentCredential[];
  receiptFile: File | null;
  receiptPreview: string | null;
  onReceiptSelect: (file: File) => void;
  total: number;
  placing: boolean;
  onPlaceOrder: () => void;
}

export function CartCheckoutSection({
  addr,
  onAddrChange,
  payment,
  onPaymentChange,
  paymentCredentials,
  receiptFile,
  receiptPreview,
  onReceiptSelect,
  total,
  placing,
  onPlaceOrder,
}: CartCheckoutSectionProps) {
  const matchingCredentials = (paymentCredentials ?? []).filter((c) => {
    const plat = c.platform?.toLowerCase() || "";
    if (payment === "jazzcash") return plat.includes("jazz");
    if (payment === "easypaisa") return plat.includes("easy");
    if (payment === "bank_transfer") return !plat.includes("jazz") && !plat.includes("easy");
    return false;
  });

  return (
    <div className="card space-y-6">
      <h2 className="font-bold text-xl text-brand pb-2 border-b border-border">Delivery Details</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
        <Input
          label="Full Name *"
          value={addr.name}
          onChange={(e) => onAddrChange("name", e.target.value)}
          placeholder="Ahmed Khan"
        />
        <Input
          label="Phone Number *"
          value={addr.phone}
          onChange={(e) => onAddrChange("phone", e.target.value)}
          placeholder="03XX-XXXXXXX"
        />
        <div className="sm:col-span-2">
          <Input
            label="Street Address *"
            value={addr.address}
            onChange={(e) => onAddrChange("address", e.target.value)}
            placeholder="House/Flat, Street, Area"
          />
        </div>
        <Input
          label="City *"
          value={addr.city}
          onChange={(e) => onAddrChange("city", e.target.value)}
          placeholder="Lahore"
        />
        <Select
          label="Province *"
          value={addr.province}
          onChange={(e) => onAddrChange("province", e.target.value)}
          options={PROVINCES.map((p) => ({ value: p, label: p }))}
        />
      </div>

      <div className="pt-2">
        <p className="font-bold text-base text-brand mb-3">Payment Method</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { value: "cod", label: "Cash on Delivery", icon: "💵", desc: "Pay when you receive" },
            { value: "jazzcash", label: "JazzCash", icon: "📱", desc: "Instant transfer" },
            { value: "easypaisa", label: "EasyPaisa", icon: "📲", desc: "Secure digital payment" },
            { value: "bank_transfer", label: "Bank Transfer", icon: "🏦", desc: "Direct to bank" },
          ].map((p) => (
            <button
              key={p.value}
              onClick={() => onPaymentChange(p.value)}
              className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                payment === p.value
                  ? "border-accent bg-accent/5 ring-4 ring-accent/10"
                  : "border-border bg-surface hover:border-accent/40"
              }`}
            >
              <span className="text-2xl mt-0.5">{p.icon}</span>
              <div>
                <div className={`font-bold text-sm ${payment === p.value ? "text-accent" : "text-text"}`}>
                  {p.label}
                </div>
                <div className="text-xs text-muted mt-0.5">{p.desc}</div>
              </div>
            </button>
          ))}
        </div>

        {["jazzcash", "easypaisa", "bank_transfer"].includes(payment) && paymentCredentials && (
          <div className="mt-6 p-5 border border-border rounded-xl bg-surface/50">
            <h3 className="font-bold text-brand mb-2">Upload Payment Receipt</h3>
            <p className="text-xs text-muted mb-4">
              Please transfer the total amount to the account below and upload a screenshot of the
              successful transaction.
            </p>

            {matchingCredentials.map((cred, idx) => (
              <div key={idx} className="bg-card-bg p-3 rounded-lg border border-border mb-4">
                <div className="text-[10px] font-bold text-muted uppercase tracking-wider mb-1">
                  {cred.platform}
                </div>
                <div className="font-black text-lg text-brand">{cred.accountNumber}</div>
                <div className="text-sm font-semibold text-text">{cred.accountName}</div>
              </div>
            ))}

            <div className="relative aspect-[2/1] rounded-xl border-2 border-dashed border-border/50 hover:border-accent/50 group flex flex-col items-center justify-center overflow-hidden bg-card-bg cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onReceiptSelect(f);
                }}
              />
              {receiptPreview ? (
                <div className="absolute inset-0 z-0">
                  <img
                    src={receiptPreview}
                    alt="Receipt Preview"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-xs font-bold bg-black/50 px-3 py-1.5 rounded-full backdrop-blur-sm">
                      Change Image
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center p-4">
                  <span className="text-3xl mb-2 block opacity-50">🧾</span>
                  <span className="text-sm font-bold text-brand block">
                    Click to upload screenshot
                  </span>
                  <span className="text-[10px] text-muted block mt-1">PNG, JPG up to 5MB</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="pt-6 mt-6 border-t border-border">
        {payment !== "cod" && !receiptFile && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold p-4 rounded-xl mb-4 flex items-center gap-2">
            <span>⚠️</span>
            <span>Please upload your payment receipt to complete your order.</span>
          </div>
        )}
        <Button
          onClick={onPlaceOrder}
          loading={placing}
          disabled={
            !addr.name ||
            !addr.phone ||
            !addr.address ||
            !addr.city ||
            (payment !== "cod" && !receiptFile)
          }
          variant="primary"
          fullWidth
          size="lg"
          className="h-14 font-extrabold text-base shadow-lg shadow-brand/20"
        >
          🔒 Place Order • {formatPrice(total)}
        </Button>

        <div className="flex items-center justify-center gap-4 py-3 mt-4 border border-border bg-surface/50 rounded-xl">
          <div className="flex items-center gap-1.5 text-[11px] text-muted font-bold">
            <span className="text-base">🔒</span> Secure Payment
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-muted font-bold border-l border-border pl-4">
            <span className="text-base">🛡️</span> Satisfaction Guarantee
          </div>
        </div>
        <p className="text-center text-xs text-muted mt-4">
          By placing your order, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
