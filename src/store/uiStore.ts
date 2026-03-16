"use client";

import { create } from "zustand";

type UIStore = {
  isCartOpen: boolean;
  isMobileMenuOpen: boolean;
  isPWAPromptVisible: boolean;
  searchQuery: string;

  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
  showPWAPrompt: () => void;
  dismissPWAPrompt: () => void;
  setSearchQuery: (q: string) => void;
};

export const useUIStore = create<UIStore>((set) => ({
  isCartOpen: false,
  isMobileMenuOpen: false,
  isPWAPromptVisible: false,
  searchQuery: "",

  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((s) => ({ isCartOpen: !s.isCartOpen })),
  toggleMobileMenu: () => set((s) => ({ isMobileMenuOpen: !s.isMobileMenuOpen })),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
  showPWAPrompt: () => set({ isPWAPromptVisible: true }),
  dismissPWAPrompt: () => set({ isPWAPromptVisible: false }),
  setSearchQuery: (q) => set({ searchQuery: q }),
}));
