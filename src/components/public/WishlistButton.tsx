"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export function WishlistButton({ productId, className = "", iconSize = "text-xl" }: { productId: string, className?: string, iconSize?: string }) {
  const { data: session, status } = useSession();
  const [isWished, setIsWished] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Basic local state hydration if logged in
    // Ideally we should inject initial state, but a quick ping works to sync UI
    if (status === "authenticated") {
      fetch("/api/wishlists")
        .then((r) => r.json())
        .then((data) => {
          if (data.items?.some((p: any) => p.id === productId)) {
            setIsWished(true);
          }
        })
        .catch(() => {});
    }
  }, [status, productId]);

  async function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault(); // prevent triggering parent links if inside one
    e.stopPropagation();

    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/wishlist");
      return;
    }

    setLoading(true);
    try {
      if (isWished) {
        await fetch(`/api/wishlists?productId=${productId}`, { method: "DELETE" });
        setIsWished(false);
      } else {
        await fetch("/api/wishlists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        setIsWished(true);
      }
      router.refresh(); // optionally refresh Server Components if needed
    } catch (err) {
      console.error("Failed to toggle wishlist");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggleWishlist}
      disabled={loading || status === "loading"}
      className={`relative rounded-full flex items-center justify-center transition-all ${
        isWished 
          ? "bg-red-50 text-red-500 border border-red-200 hover:bg-red-100" 
          : "bg-surface text-muted border border-border hover:bg-surface hover:text-red-500 hover:border-red-200"
      } ${className} ${loading ? "opacity-50" : ""}`}
      title={isWished ? "Remove from Wishlist" : "Add to Wishlist"}
      aria-label="Toggle Wishlist"
    >
      <span className={`${iconSize} leading-none ${isWished ? "animate-pulse" : ""}`}>
        {isWished ? "❤️" : "🤍"}
      </span>
    </button>
  );
}
