import { describe, it, expect, beforeEach } from "vitest";
import { useViewingStore } from "@/store/viewingStore";
import { getViewingCount } from "@/lib/utils";

describe("useViewingStore", () => {
  beforeEach(() => {
    useViewingStore.setState({ counts: {}, bases: {}, _intervalStarted: true });
  });

  it("initializes a product view count from getViewingCount and keeps it consistent", () => {
    const store = useViewingStore.getState();
    store.trackProduct("prod-1");
    const first = useViewingStore.getState().counts["prod-1"];
    expect(first).toBe(getViewingCount("prod-1"));

    useViewingStore.getState().trackProduct("prod-1");
    const second = useViewingStore.getState().counts["prod-1"];
    expect(second).toBe(first);
  });

  it("sums unique product view counts accurately for cart mode", () => {
    const store = useViewingStore.getState();
    store.trackProduct("prod-a");
    store.trackProduct("prod-b");
    const state = useViewingStore.getState();
    const c1 = state.counts["prod-a"];
    const c2 = state.counts["prod-b"];

    const uniqueIds = Array.from(new Set(["prod-a", "prod-b", "prod-a"]));
    const total = uniqueIds.reduce((sum, id) => sum + (state.counts[id] ?? 0), 0);
    expect(total).toBe(c1 + c2);
    expect(state.getCartTotal(["prod-a", "prod-b"])).toBe(c1 + c2);
  });
});
