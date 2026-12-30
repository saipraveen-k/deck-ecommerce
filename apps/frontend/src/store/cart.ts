import { create } from 'zustand';
import api from '@/lib/api';
import type { LineItem } from '@/lib/shop';

interface CartState {
  /** null until the cart has loaded */
  items: LineItem[] | null;
  refresh: () => Promise<void>;
  clear: () => void;
}

export const useCart = create<CartState>((set) => ({
  items: null,
  refresh: async () => {
    const { data } = await api.get('/cart');
    set({ items: data.items ?? [] });
  },
  clear: () => set({ items: null }),
}));

export const countItems = (items: LineItem[] | null) => (items ?? []).reduce((n, i) => n + i.quantity, 0);
export const cartTotal = (items: LineItem[] | null) =>
  (items ?? []).reduce((sum, i) => sum + Number(i.variant.price) * i.quantity, 0);
