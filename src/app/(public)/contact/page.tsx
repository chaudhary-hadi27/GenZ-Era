"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  function set(k: string, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Something went wrong");
        return;
      }

      setStatus("sent");
    } catch {
      setStatus("error");
      setErrorMsg("Network error. Please try again.");
    }
  }

  return (
    <div className="container-pad py-16 max-w-2xl mx-auto">
      <div className="text-center mb-10">
        <h1 className="font-display font-bold text-3xl text-brand mb-2">Get in Touch</h1>
        <p className="text-muted">We&apos;re here to help. Send us a message and we&apos;ll respond within 24 hours.</p>
      </div>

      {status === "sent" ? (
        <div className="card text-center py-12">
          <div className="text-5xl mb-4">✅</div>
          <h2 className="font-bold text-xl text-brand mb-2">Message Sent!</h2>
          <p className="text-muted">We&apos;ll get back to you within 24 hours.</p>
        </div>
      ) : (
        <div className="card">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Your Name *" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ahmed Khan" required />
              <Input label="Email *" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@email.com" required />
            </div>
            <Input label="Subject" value={form.subject} onChange={(e) => set("subject", e.target.value)} placeholder="Order inquiry, product question…" />
            <Textarea label="Message *" value={form.message} onChange={(e) => set("message", e.target.value)} placeholder="How can we help you?" rows={5} required />

            {status === "error" && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-2.5">
                ⚠️ {errorMsg}
              </div>
            )}

            <Button type="submit" variant="primary" fullWidth size="lg" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send Message 📨"}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-border grid grid-cols-3 gap-4 text-center">
            {[
              { icon: "💬", label: "WhatsApp", sub: "Fastest response" },
              { icon: "📧", label: "Email", sub: "Within 24 hours" },
              { icon: "🕐", label: "Hours", sub: "9am – 9pm PKT" },
            ].map((c) => (
              <div key={c.label}>
                <div className="text-2xl mb-1">{c.icon}</div>
                <div className="text-sm font-semibold text-text">{c.label}</div>
                <div className="text-xs text-muted">{c.sub}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
