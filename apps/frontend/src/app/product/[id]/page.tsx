'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import io from 'socket.io-client';
import api from '@/lib/api';
import { messageFrom, type Product, type Variant } from '@/lib/shop';
import { Price, ProductImage } from '@/components/ProductCard';
import { useCart } from '@/store/cart';
import { useSession } from '@/store/useAuthStore';

export default function ProductDetails() {
  const { id } = useParams();
  const router = useRouter();
  const { signedIn } = useSession();
  const refreshCart = useCart((s) => s.refresh);
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.get(`/products/${id}`)
      .then((res) => { setProduct(res.data); setColor(res.data.variants[0]?.color ?? ''); })
      .catch((e) => setError(messageFrom(e, 'This product didn’t load. Refresh the page to try again.')));

    // Stock changes show up while the page is open
    const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000');
    socket.on('stockUpdated', (data: { productId: number; variantId: number; newStock: number }) => {
      if (data.productId !== Number(id)) return;
      const update = (v: Variant) => (v.id === data.variantId ? { ...v, stock: data.newStock } : v);
      setProduct((prev) => prev && { ...prev, variants: prev.variants.map(update) });
    });
    return () => { socket.disconnect(); };
  }, [id]);

  if (error) {
    return (
      <div className="wrap py-16">
        <h1 className="title">{error}</h1>
        <p className="mt-3"><Link href="/" className="link">See everything in the shop</Link></p>
      </div>
    );
  }
  if (!product) {
    return <div role="status" className="wrap grid gap-10 py-10 md:grid-cols-2"><div className="aspect-[4/5] animate-pulse rounded-lg bg-mist" /><span className="sr-only">Loading</span></div>;
  }

  const colors = [...new Set(product.variants.map((v) => v.color))];
  const sizes = product.variants.filter((v) => v.color === color);
  const selected = sizes.find((v) => v.size === size);
  const shown = selected ?? sizes[0];
  const soldOut = product.variants.every((v) => v.stock <= 0);

  const addToCart = async () => {
    if (!selected) return;
    if (!signedIn) {
      toast('Sign in to start a cart');
      router.push(`/deck-login?next=/product/${product.id}`);
      return;
    }
    setAdding(true);
    try {
      await api.post('/cart/add', { variantId: selected.id, quantity: 1 });
      await refreshCart();
      toast.success('Added to cart');
    } catch (e) {
      toast.error(messageFrom(e, 'That didn’t go in your cart. Try again.'));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="wrap grid gap-8 py-8 md:grid-cols-[1.15fr_1fr] md:gap-14">
      <div className="space-y-4">
        {(product.images.length ? product.images : [{ imageUrl: '' }]).map((image, i) => (
          <ProductImage key={i} product={{ images: image.imageUrl ? [image] : [] }} className="rounded-lg" />
        ))}
      </div>

      <div className="h-fit md:sticky md:top-28">
        <h1 className="text-balance text-3xl font-extrabold leading-tight sm:text-4xl" style={{ fontStretch: '112%' }}>{product.name}</h1>
        {shown && <p className="mt-3 text-xl"><Price {...shown} /></p>}
        <p className="mt-5 max-w-prose leading-relaxed text-slate">{product.description}</p>

        <fieldset className="mt-8">
          <legend className="mb-2 font-semibold">Colour{colors.length === 1 && <span className="font-normal text-slate"> {color}</span>}</legend>
          {colors.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {colors.map((name) => (
                <label key={name} className="option">
                  <input type="radio" name="color" checked={name === color} onChange={() => { setColor(name); setSize(''); }} className="sr-only" />{name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="mt-6">
          <legend className="mb-2 font-semibold">Size</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((v) => (
              <label key={v.id} className="option">
                <input type="radio" name="size" checked={v.size === size} disabled={v.stock <= 0} onChange={() => setSize(v.size)} className="sr-only" />
                {v.size}{v.stock <= 0 && <span className="sr-only">, sold out</span>}
              </label>
            ))}
          </div>
          <p aria-live="polite" className="mt-3 min-h-6 text-slate">
            {selected && selected.stock <= 5 && selected.stock > 0 && `Only ${selected.stock} left in ${selected.size}`}
            {selected && selected.stock <= 0 && `${selected.size} just sold out`}
          </p>
        </fieldset>

        <button onClick={addToCart} disabled={!selected || selected.stock <= 0 || adding} className="btn btn-main mt-3 w-full">
          {soldOut ? 'Sold out' : !selected ? 'Choose a size' : adding ? 'Adding…' : 'Add to cart'}
        </button>
        <p className="mt-4 text-slate">Delivery is free on every order.</p>
      </div>
    </div>
  );
}
