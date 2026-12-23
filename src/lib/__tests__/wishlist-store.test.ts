import { describe, expect, it, vi, beforeEach } from "vitest";
import { wishlistStore } from "../wishlist-store";

describe("wishlistStore optimistic toggle", () => {
  beforeEach(() => {
    wishlistStore.reset();
    vi.restoreAllMocks();
  });

  it("adds and removes product optimistically on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items: [] }) });
    vi.stubGlobal("fetch", fetchMock);

    expect(wishlistStore.has("prod-1")).toBe(false);
    const addPromise = wishlistStore.toggle("prod-1");
    expect(wishlistStore.has("prod-1")).toBe(true);
    const addResult = await addPromise;
    expect(addResult).toEqual({ wished: true, ok: true });

    const removePromise = wishlistStore.toggle("prod-1");
    expect(wishlistStore.has("prod-1")).toBe(false);
    const removeResult = await removePromise;
    expect(removeResult).toEqual({ wished: false, ok: true });
  });

  it("rolls back optimistic add when API fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);

    const promise = wishlistStore.toggle("prod-2");
    expect(wishlistStore.has("prod-2")).toBe(true);
    const result = await promise;
    expect(result).toEqual({ wished: false, ok: false });
    expect(wishlistStore.has("prod-2")).toBe(false);
  });

  it("deduplicates concurrent ensureLoaded calls into a single fetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [{ id: "prod-3" }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await Promise.all([
      wishlistStore.ensureLoaded(),
      wishlistStore.ensureLoaded(),
      wishlistStore.ensureLoaded(),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(wishlistStore.has("prod-3")).toBe(true);
  });
});
