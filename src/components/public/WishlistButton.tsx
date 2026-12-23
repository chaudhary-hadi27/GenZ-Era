"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { wishlistStore } from "@/lib/wishlist-store";

export function WishlistButton({
  productId,
  className = "",
  iconSize = "w-4 h-4",
}: {
  productId: string;
  className?: string;
  iconSize?: string;
}) {
  const { status } = useSession();
  const router = useRouter();
  const [popping, setPopping] = useState(false);

  const isWished = useSyncExternalStore(
    wishlistStore.subscribe,
    () => wishlistStore.has(productId),
    () => false
  );

  useEffect(() => {
    if (status === "authenticated") {
      wishlistStore.ensureLoaded();
    } else if (status === "unauthenticated") {
      wishlistStore.reset();
    }
  }, [status]);

  async function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/wishlist");
      return;
    }

    setPopping(true);
    setTimeout(() => setPopping(false), 200);
    await wishlistStore.toggle(productId);
  }

  return (
    <button
      type="button"
      onClick={toggleWishlist}
      className={`relative rounded-full flex items-center justify-center transition-all duration-150 active:scale-90 ${
        isWished
          ? "bg-red-50 text-red-500 border border-red-200 hover:bg-red-100 shadow-sm"
          : "bg-surface/90 backdrop-blur-sm text-muted border border-border hover:bg-surface hover:text-red-500 hover:border-red-200"
      } ${className}`}
      title={isWished ? "Remove from Wishlist" : "Add to Wishlist"}
      aria-label={isWished ? "Remove from Wishlist" : "Add to Wishlist"}
      aria-pressed={isWished}
    >
      <Heart
        className={`${iconSize} transition-transform duration-150 ${
          popping ? "scale-125" : "scale-100"
        } ${isWished ? "fill-red-500 text-red-500" : "text-current"}`}
        strokeWidth={2}
      />
    </button>
  );
}
