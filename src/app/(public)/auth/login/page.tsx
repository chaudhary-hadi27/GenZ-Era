"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input, PasswordInput } from "@/components/ui/Input";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleCredentials(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError("Invalid email or password.");
    } else {
      router.refresh();
      router.push(callbackUrl);
    }
  }

  async function handleOAuth(provider: string) {
    setOauthLoading(provider);
    await signIn(provider, { callbackUrl });
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-orange-400 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
            🛍️
          </div>
          <h1 className="font-display font-bold text-2xl text-brand">Welcome back</h1>
          <p className="text-muted text-sm mt-1">Sign in to continue shopping</p>
        </div>

        <div className="card space-y-4">
          {/* OAuth */}
          <Button
            onClick={() => handleOAuth("google")}
            loading={oauthLoading === "google"}
            variant="secondary"
            fullWidth
            size="md"
          >
            <span className="text-lg">G</span>
            Continue with Google
          </Button>
          <Button
            onClick={() => handleOAuth("facebook")}
            loading={oauthLoading === "facebook"}
            variant="secondary"
            fullWidth
            size="md"
          >
            <span className="text-lg">f</span>
            Continue with Facebook
          </Button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted">or sign in with email</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Credentials form */}
          <form onSubmit={handleCredentials} className="space-y-3">
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            <PasswordInput
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />

            {error && (
              <p className="text-xs text-red-500 font-medium bg-red-50 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            <Button type="submit" loading={loading} variant="primary" fullWidth size="md">
              Sign In
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            No account?{" "}
            <Link href="/auth/register" className="text-accent font-semibold hover:underline">
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-muted">Loading...</div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
