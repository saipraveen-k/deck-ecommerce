import axios from 'axios';

export interface Variant {
  id: number;
  size: string;
  color: string;
  sku: string;
  price: string;
  mrp: string;
  stock: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  gender: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DRAFT';
  images: { imageUrl: string }[];
  variants: Variant[];
}

export interface LineItem {
  id: number;
  quantity: number;
  variant: Variant & { product: Product };
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger' } as Intl.NumberFormatOptions);
export const formatPrice = (amount: string | number) => rupees.format(Number(amount));

/** The server's own explanation when it gave one. */
export const messageFrom = (error: unknown, fallback: string): string => {
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return 'We can’t reach the shop right now. Check your connection and try again.';
  return error.response.data?.message || fallback;
};
