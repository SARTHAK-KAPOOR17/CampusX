// client/src/store/wishlistStore.js
import { create } from 'zustand';
import { wishlistApi } from '../services/api';
import { useAuthStore } from './authStore';

// shortcut: loads the newest 50 saved items (API page cap); add paging if users save more.
export const useWishlistStore = create((set, get) => ({
  items: [], // products in marketplace card shape, from GET /api/wishlist
  loading: false,

  load: async () => {
    if (!useAuthStore.getState().user) {
      set({ items: [], loading: false });
      return;
    }
    set({ loading: true });
    try {
      const res = await wishlistApi.list({ limit: 50 });
      set({ items: res?.data?.products || [], loading: false });
    } catch {
      set({ loading: false });
    }
  },

  has: (productId) => get().items.some((p) => p.id === productId),

  // Resolves to true when the product is saved afterwards.
  toggle: async (product) => {
    if (!product?.id || !useAuthStore.getState().user) return false;
    const previous = get().items;
    const exists = previous.some((p) => p.id === product.id);
    set({ items: exists ? previous.filter((p) => p.id !== product.id) : [product, ...previous] });
    try {
      if (exists) {
        await wishlistApi.remove(product.id);
      } else {
        await wishlistApi.add(product.id);
      }
      return !exists;
    } catch {
      set({ items: previous });
      return exists;
    }
  },

  remove: async (productId) => {
    if (get().has(productId)) await get().toggle({ id: productId });
  },

  clear: () => set({ items: [], loading: false }),
}));
