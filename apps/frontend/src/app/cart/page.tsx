'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { formatPrice, messageFrom } from '@/lib/shop';
import { ProductImage } from '@/components/ProductCard';
import { cartTotal, useCart } from '@/store/cart';
import { useSession } from '@/store/useAuthStore';

function Empty({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="wrap py-16">
      <h1 className="title">{title}</h1>
      <p className="mb-6 mt-2 text-slate">{text}</p>
      <Link href={href} className="btn btn-main">{action}</Link>
    </div>
  );
}

export default function CartPage() {
  const { ready, signedIn } = useSession();
  const { items, refresh } = useCart();
  const [busy, setBusy] = useState(false);

  const change = async (request: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await request();
      await refresh();
    } catch (e) {
      toast.error(messageFrom(e, 'Your cart didn’t change. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (ready && !signedIn) return <Empty title="Sign in to see your cart" text="Your cart is saved to your account, so it’s the same on every device." href="/deck-login?next=/cart" action="Sign in" />;
  if (!items) return <div role="status" className="wrap py-16 text-slate">Loading your cart…</div>;
  if (items.length === 0) return <Empty title="Your cart is empty" text="Anything you add will wait for you here." href="/" action="See everything in the shop" />;

  return (
    <div className="wrap py-10">
      <h1 className="title mb-8">Your cart</h1>
      <div className="grid gap-10 md:grid-cols-[1fr_20rem]">
        <ul className="divide-y divide-navy/15 border-y border-navy/15">
          {items.map((item) => {
            const { product, size, price, stock } = item.variant;
            return (
              <li key={item.id} className="flex gap-4 py-5">
                <Link href={`/product/${product.id}`} className="w-24 shrink-0"><ProductImage product={product} className="rounded" /></Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/product/${product.id}`} className="font-semibold underline-offset-4 hover:underline">{product.name}</Link>
                  <p className="text-slate">Size {size}</p>
                  {item.quantity > stock && <p className="font-medium text-error">{stock > 0 ? `Only ${stock} left. Lower the quantity to check out.` : 'Sold out. Remove it to check out.'}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2">
                    <div className="flex items-center rounded-full border border-navy/30">
                      <button aria-label={`One fewer ${product.name}`} disabled={busy} onClick={() => change(() => api.put('/cart/update', { itemId: item.id, quantity: item.quantity - 1 }))} className="grid h-11 w-11 place-items-center rounded-full hover:bg-sky"><Minus className="h-4 w-4" /></button>
                      <span className="min-w-6 text-center tabular-nums">{item.quantity}</span>
                      <button aria-label={`One more ${product.name}`} disabled={busy || item.quantity >= stock} onClick={() => change(() => api.put('/cart/update', { itemId: item.id, quantity: item.quantity + 1 }))} className="grid h-11 w-11 place-items-center rounded-full hover:bg-sky disabled:opacity-30"><Plus className="h-4 w-4" /></button>
                    </div>
                    <button disabled={busy} onClick={() => change(() => api.delete(`/cart/${item.id}`))} className="link min-h-11">Remove</button>
                  </div>
                </div>
                <p className="font-semibold tabular-nums">{formatPrice(Number(price) * item.quantity)}</p>
              </li>
            );
          })}
        </ul>

        <div className="h-fit rounded-lg bg-mist p-6 md:sticky md:top-28">
          <dl className="space-y-2">
            <div className="flex justify-between"><dt>Delivery</dt><dd>Free</dd></div>
            <div className="flex justify-between text-xl font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(cartTotal(items))}</dd></div>
          </dl>
          {items.some((i) => i.quantity > i.variant.stock)
            ? <button disabled className="btn btn-main mt-6 w-full">Check out</button>
            : <Link href="/checkout" className="btn btn-main mt-6 w-full">Check out</Link>}
        </div>
      </div>
    </div>
  );
}
