"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cartStore";
import { formatPrice } from "@/lib/utils";

type WishlistProduct = {
  id: string;
  name: string;
  slug: string;
  priceInPaisa: number;
  compareAtPriceInPaisa: number | null;
  images: Array<{ url: string; isCover: boolean; alt: string; publicId: string }>;
  stock: number;
  isActive: boolean;
};

function getCover(images: WishlistProduct["images"]): string {
  const cover = images.find((i) => i.isCover);
  return cover?.url ?? images[0]?.url ?? "";
}

export default function WishlistPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const [items, setItems] = useState<WishlistProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/wishlist");
      return;
    }
    if (status === "authenticated") {
      fetch("/api/wishlists")
        .then((r) => r.json())
        .then((data) => setItems(data.items ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [status, router]);

  async function handleRemove(productId: string) {
    setRemovingId(productId);
    try {
      await fetch(`/api/wishlists?productId=${productId}`, { method: "DELETE" });
      setItems((prev) => prev.filter((p) => p.id !== productId));
    } catch {}
    setRemovingId(null);
  }

  function handleAddToCart(product: WishlistProduct) {
    const coverUrl = getCover(product.images);
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      imageUrl: coverUrl,
      priceInPaisa: product.priceInPaisa,
      quantity: 1,
      selectedVariants: {},
    });
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 2000);
  }

  if (status === "loading" || loading) {
    return (
      <div className="container-pad py-20 text-center">
        <div className="animate-pulse">
          <div className="w-12 h-12 bg-surface rounded-full mx-auto mb-4" />
          <div className="h-6 bg-surface rounded-lg w-48 mx-auto mb-2" />
          <div className="h-4 bg-surface rounded-lg w-64 mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="container-pad py-10 min-h-[60vh] pb-24">
      <div className="flex items-center gap-3 mb-8">
        <span className="text-4xl">❤️</span>
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-brand">Your Wishlist</h1>
          <p className="text-muted text-sm mt-0.5">
            {items.length} {items.length === 1 ? "item" : "items"} saved for later
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-20 bg-surface border border-border rounded-2xl">
          <span className="text-5xl opacity-50 mb-4 block">🤍</span>
          <h2 className="font-bold text-xl text-brand mb-2">Your wishlist is empty</h2>
          <p className="text-muted text-sm mb-6 max-w-sm mx-auto">
            You haven&apos;t saved any items yet. Browse our collections and tap the heart icon to save products you love!
          </p>
          <Link href="/products" className="btn-primary inline-flex">Explore Products →</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((product) => {
            const coverUrl = getCover(product.images);
            const hasDiscount = product.compareAtPriceInPaisa && product.compareAtPriceInPaisa > product.priceInPaisa;
            const discountPct = hasDiscount
              ? Math.round((1 - product.priceInPaisa / product.compareAtPriceInPaisa!) * 100)
              : 0;
            const isRemoving = removingId === product.id;
            const justAdded = addedId === product.id;
            const inStock = product.stock > 0;

            return (
              <div
                key={product.id}
                className={`card-sm overflow-hidden transition-all duration-300 ${isRemoving ? "opacity-50 scale-95" : ""}`}
              >
                {/* Image */}
                <Link href={`/products/${product.slug}`} className="block relative aspect-square bg-surface">
                  {coverUrl ? (
                    <Image src={coverUrl} alt={product.name} fill className="object-cover" sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 25vw" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl text-muted">📷</div>
                  )}
                  {hasDiscount && (
                    <span className="absolute top-2 left-2 bg-accent text-white text-[10px] font-bold px-2 py-0.5 rounded-lg">
                      -{discountPct}%
                    </span>
                  )}
                  {!inStock && (
                    <div className="absolute inset-0 bg-brand/40 flex items-center justify-center">
                      <span className="bg-surface text-brand font-bold text-xs px-3 py-1.5 rounded-xl">Out of Stock</span>
                    </div>
                  )}
                </Link>

                {/* Info */}
                <div className="p-3 space-y-2">
                  <Link href={`/products/${product.slug}`} className="font-semibold text-sm text-text hover:text-accent transition-colors line-clamp-2">
                    {product.name}
                  </Link>

                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-brand">{formatPrice(product.priceInPaisa)}</span>
                    {hasDiscount && (
                      <span className="text-xs text-muted line-through">{formatPrice(product.compareAtPriceInPaisa!)}</span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => inStock && handleAddToCart(product)}
                      disabled={!inStock || justAdded}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                        justAdded
                          ? "bg-green-500 text-white"
                          : inStock
                          ? "btn-primary"
                          : "bg-surface text-muted cursor-not-allowed"
                      }`}
                    >
                      {justAdded ? "✓ Added!" : inStock ? "🛒 Add to Cart" : "Out of Stock"}
                    </button>
                    <button
                      onClick={() => handleRemove(product.id)}
                      disabled={isRemoving}
                      className="w-10 h-10 flex items-center justify-center rounded-xl border border-border text-red-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all shrink-0"
                      aria-label="Remove from wishlist"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
