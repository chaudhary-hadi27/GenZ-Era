"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SettingsSectionCard } from "./SettingsSectionCard";
import type { PaymentCredential } from "./types";

interface PaymentsShippingSectionProps {
  freeShipping: string;
  onFreeShippingChange: (v: string) => void;
  deliveryFee: string;
  onDeliveryFeeChange: (v: string) => void;
  paymentCredentials: PaymentCredential[];
  onAddCredential: () => void;
  onUpdateCredential: (index: number, field: keyof PaymentCredential, value: string) => void;
  onRemoveCredential: (index: number) => void;
  whatsappNumber: string;
  onWhatsappNumberChange: (v: string) => void;
  whatsappGroupLink: string;
  onWhatsappGroupLinkChange: (v: string) => void;
}

export function PaymentsShippingSection({
  freeShipping,
  onFreeShippingChange,
  deliveryFee,
  onDeliveryFeeChange,
  paymentCredentials,
  onAddCredential,
  onUpdateCredential,
  onRemoveCredential,
  whatsappNumber,
  onWhatsappNumberChange,
  whatsappGroupLink,
  onWhatsappGroupLinkChange,
}: PaymentsShippingSectionProps) {
  return (
    <div>
      <SettingsSectionCard
        title="Delivery & Free Shipping"
        description="Set your standard delivery fee (Rs.) and the cart subtotal required to unlock Free Delivery across the cart, drawer, and product pages."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Standard Delivery Fee (Rs.)"
            type="number"
            min={0}
            value={deliveryFee}
            onChange={(e) => onDeliveryFeeChange(e.target.value)}
            hint="Use 0 for free delivery on all orders."
          />
          <Input
            label="Free Shipping Above (Rs.)"
            type="number"
            min={0}
            value={freeShipping}
            onChange={(e) => onFreeShippingChange(e.target.value)}
            hint="Use 0 to disable free-shipping threshold."
          />
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        title="Manual Payment Accounts"
        description="Bank, JazzCash, and EasyPaisa accounts shown at checkout and on the Membership page."
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted">
            {paymentCredentials.length} {paymentCredentials.length === 1 ? "account" : "accounts"}
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={onAddCredential}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Account</span>
          </Button>
        </div>

        {paymentCredentials.length === 0 ? (
          <p className="text-xs text-muted py-2">No payment accounts configured yet.</p>
        ) : (
          <div className="space-y-3">
            {paymentCredentials.map((pc, i) => (
              <div
                key={i}
                className="p-4 rounded-xl border border-border bg-glass grid sm:grid-cols-[140px_1fr_1fr_auto] gap-3 items-end"
              >
                <div>
                  <label className="label">Platform</label>
                  <select
                    className="select text-xs py-2"
                    value={pc.platform}
                    onChange={(e) => onUpdateCredential(i, "platform", e.target.value)}
                  >
                    <option value="JazzCash">JazzCash</option>
                    <option value="EasyPaisa">EasyPaisa</option>
                    <option value="SadaPay">SadaPay</option>
                    <option value="NayaPay">NayaPay</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <Input
                  label="Account Number"
                  value={pc.accountNumber}
                  onChange={(e) => onUpdateCredential(i, "accountNumber", e.target.value)}
                  placeholder="03xx-xxxxxxx"
                />
                <Input
                  label="Account Title"
                  value={pc.accountName}
                  onChange={(e) => onUpdateCredential(i, "accountName", e.target.value)}
                  placeholder="Account holder name"
                />
                <button
                  type="button"
                  onClick={() => onRemoveCredential(i)}
                  aria-label="Remove payment account"
                  className="p-2 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SettingsSectionCard>

      <SettingsSectionCard
        title="WhatsApp Support"
        description="Floating WhatsApp support button and community invite link."
      >
        <Input
          label="WhatsApp Number (with country code)"
          value={whatsappNumber}
          onChange={(e) => onWhatsappNumberChange(e.target.value)}
          placeholder="923001234567"
        />
        <Input
          label="WhatsApp Group Invite URL"
          value={whatsappGroupLink}
          onChange={(e) => onWhatsappGroupLinkChange(e.target.value)}
          placeholder="https://chat.whatsapp.com/..."
        />
      </SettingsSectionCard>
    </div>
  );
}
