'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { formatPrice, messageFrom, type LineItem } from '@/lib/shop';
import { ProductImage } from '@/components/ProductCard';
import { useAuthStore, useSession } from '@/store/useAuthStore';

interface Order {
  id: number;
  createdAt: string;
  totalAmount: string;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: string;
  items: LineItem[];
}

const PAYMENT = { PENDING: 'Not paid', PAID: 'Paid', FAILED: 'Payment failed', REFUNDED: 'Refunded' };
const sentence = (word: string) => word.charAt(0) + word.slice(1).toLowerCase();

export default function Profile() {
  const router = useRouter();
  const { ready, signedIn, user } = useSession();
  const logout = useAuthStore((s) => s.logout);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    if (!signedIn) { router.replace('/deck-login?next=/profile'); return; }
    api.get('/orders/history')
      .then((res) => setOrders(res.data))
      .catch((e) => setError(messageFrom(e, 'Your orders didn’t load. Refresh the page to try again.')));
  }, [ready, signedIn, router]);

  const signOut = async () => {
    await api.post('/auth/logout').catch(() => {});
    logout();
    router.push('/');
  };

  if (!signedIn) return <div role="status" className="wrap py-16 text-slate">Loading your orders…</div>;

  return (
    <div className="wrap py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">Your orders</h1>
          <p className="mt-1 text-slate">Signed in as {user?.email || user?.name}</p>
        </div>
        <button onClick={signOut} className="btn border-2 border-navy hover:bg-sky">Sign out</button>
      </div>

      {error && <p role="alert" className="notice">{error}</p>}
      {!error && !orders && <p role="status" className="text-slate">Loading your orders…</p>}
      {orders?.length === 0 && (
        <div className="rounded-lg bg-mist p-8">
          <p className="text-lg font-semibold">You haven’t ordered anything yet.</p>
          <p className="mt-1"><Link href="/" className="link">See everything in the shop</Link></p>
        </div>
      )}
      <ul className="divide-y divide-navy/15 border-y border-navy/15 empty:hidden">
        {orders?.map((order) => (
          <li key={order.id} className="grid gap-4 py-6 md:grid-cols-[14rem_1fr_auto]">
            <div>
              <h2 className="text-lg font-bold">Order {order.id}</h2>
              <p className="text-slate">{new Date(order.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
              <p className="mt-1">{PAYMENT[order.paymentStatus]}{order.paymentStatus === 'PAID' && `, ${sentence(order.orderStatus).toLowerCase()}`}</p>
            </div>
            <ul className="space-y-3">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  <span className="w-12 shrink-0"><ProductImage product={item.variant.product} className="rounded" /></span>
                  <span>{item.variant.product.name}, {item.variant.size}{item.quantity > 1 && ` × ${item.quantity}`}</span>
                </li>
              ))}
            </ul>
            <p className="text-lg font-bold tabular-nums">{formatPrice(order.totalAmount)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
