"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(k: string, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed.");
        return;
      }
      // Auto sign-in after register
      await signIn("credentials", { email: form.email, password: form.password, callbackUrl: "/" });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-orange-400 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
            🛍️
          </div>
          <h1 className="font-display font-bold text-2xl text-brand">Create account</h1>
          <p className="text-muted text-sm mt-1">Join and get 100 Welcome Coins 🪙</p>
        </div>

        <div className="card space-y-4">
          <Button onClick={() => signIn("google", { callbackUrl: "/" })} variant="secondary" fullWidth>
            <span className="text-lg">G</span> Continue with Google
          </Button>
          <Button onClick={() => signIn("facebook", { callbackUrl: "/" })} variant="secondary" fullWidth>
            <span className="text-lg">f</span> Continue with Facebook
          </Button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted">or with email</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <form onSubmit={handleRegister} className="space-y-3">
            <Input label="Full Name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ahmed Khan" required />
            <Input label="Email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" required />
            <Input label="Password" type="password" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="Min 8 characters" required />
            <Input label="Confirm Password" type="password" value={form.confirm} onChange={(e) => set("confirm", e.target.value)} placeholder="Repeat password" required />

            {error && <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg font-medium">{error}</p>}

            <Button type="submit" loading={loading} variant="primary" fullWidth>
              Create Account — Get 100 Coins 🪙
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            Have an account?{" "}
            <Link href="/auth/login" className="text-accent font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
