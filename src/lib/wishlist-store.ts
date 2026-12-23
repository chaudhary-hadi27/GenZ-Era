"use client";

type Listener = () => void;

class WishlistStore {
  private ids = new Set<string>();
  private loaded = false;
  private fetching: Promise<void> | null = null;
  private listeners = new Set<Listener>();

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  has(productId: string): boolean {
    return this.ids.has(productId);
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  reset() {
    this.ids = new Set<string>();
    this.loaded = false;
    this.fetching = null;
    this.emit();
  }

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    if (this.fetching) return this.fetching;

    this.fetching = fetch("/api/wishlists")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch wishlist");
        return res.json();
      })
      .then((data: { items?: Array<{ id: string }> }) => {
        const next = new Set<string>();
        for (const item of data.items ?? []) {
          if (item?.id) next.add(item.id);
        }
        this.ids = next;
        this.loaded = true;
        this.emit();
      })
      .catch(() => {
        // Keep current set on transient network error
      })
      .finally(() => {
        this.fetching = null;
      });

    return this.fetching;
  }

  /**
   * Optimistically toggles a product in the wishlist immediately and syncs with the server.
   * Rolls back if the API request fails.
   */
  async toggle(productId: string): Promise<{ wished: boolean; ok: boolean }> {
    const wasWished = this.ids.has(productId);
    const nextWished = !wasWished;

    // Optimistic update
    const nextSet = new Set(this.ids);
    if (nextWished) {
      nextSet.add(productId);
    } else {
      nextSet.delete(productId);
    }
    this.ids = nextSet;
    this.loaded = true;
    this.emit();

    try {
      const res = await fetch(
        nextWished ? "/api/wishlists" : `/api/wishlists?productId=${encodeURIComponent(productId)}`,
        nextWished
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ productId }),
            }
          : { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Wishlist sync failed");
      return { wished: nextWished, ok: true };
    } catch {
      // Rollback optimistic update
      const rollbackSet = new Set(this.ids);
      if (wasWished) {
        rollbackSet.add(productId);
      } else {
        rollbackSet.delete(productId);
      }
      this.ids = rollbackSet;
      this.emit();
      return { wished: wasWished, ok: false };
    }
  }
}

export const wishlistStore = new WishlistStore();
