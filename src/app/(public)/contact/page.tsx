"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [supportEmail, setSupportEmail] = useState("support@shopos.pk");

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => {
        const s = d?.settings;
        if (s?.whatsappNumber) setWhatsappNumber(s.whatsappNumber);
        if (s?.supportEmail) setSupportEmail(s.supportEmail);
      })
      .catch(() => {});
  }, []);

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
    <div className="container-pad py-12 md:py-16 max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="font-display font-bold text-2xl md:text-3xl text-brand mb-2">Get in Touch</h1>
        <p className="text-muted text-sm">We&apos;re here to help. Send us a message and we&apos;ll respond within 24 hours.</p>
      </div>

      {/* Quick contact options */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {whatsappNumber && (
          <a 
            href={`https://wa.me/${whatsappNumber}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold rounded-xl transition-all hover:-translate-y-0.5 shadow-md"
          >
            💬 WhatsApp
          </a>
        )}
        <a 
          href={`mailto:${supportEmail}`} 
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand/90 text-white text-sm font-bold rounded-xl transition-all hover:-translate-y-0.5 shadow-md"
        >
          📧 Email Us
        </a>
      </div>

      {status === "sent" ? (
        <div className="card text-center py-10">
          <div className="text-4xl mb-3">✅</div>
          <h2 className="font-bold text-lg text-brand mb-1">Message Sent!</h2>
          <p className="text-muted text-sm">We&apos;ll get back to you within 24 hours.</p>
        </div>
      ) : (
        <div className="card">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
        </div>
      )}
    </div>
  );
}
