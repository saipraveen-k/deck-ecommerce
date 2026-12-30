'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { formatPrice, messageFrom, type Product, type Variant } from '@/lib/shop';
import { ProductImage } from '@/components/ProductCard';

const STATUS = { ACTIVE: 'In the shop', INACTIVE: 'Hidden', DRAFT: 'Draft' };

function Stock({ variant }: { variant: Variant }) {
  const [saved, setSaved] = useState(variant.stock);
  const save = async (input: HTMLInputElement) => {
    const stock = Number(input.value);
    if (stock === saved) return;
    try {
      await api.put('/admin/stock', { variantId: variant.id, stock });
      setSaved(stock);
      toast.success(`${variant.size}: ${stock} in stock`);
    } catch (e) {
      input.value = String(saved);
      toast.error(messageFrom(e, 'Stock didn’t save. Try again.'));
    }
  };
  return (
    <label className="flex items-center gap-2">
      <span className="min-w-8">{variant.size}</span>
      <input
        type="number" min={0} step={1} defaultValue={variant.stock}
        onBlur={(e) => save(e.currentTarget)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={`field h-10 w-16 px-2 py-0 tabular-nums ${saved < 5 ? 'border-error' : ''}`}
      />
    </label>
  );
}

function NewProduct({ onAdded }: { onAdded: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const sizes = [...new Set(v.sizes.split(',').map((s) => s.trim()).filter(Boolean))];
    const code = (text: string) => text.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-');
    setError('');
    try {
      await api.post('/admin/product', {
        name: v.name, description: v.description, gender: v.gender, brand: 'Deck',
        images: v.image ? [{ url: v.image, position: 0 }] : [],
        variants: sizes.map((size) => ({
          size, color: v.color, sku: [v.name, v.color, size].map(code).join('-'),
          price: v.price, mrp: v.mrp || v.price, stock: Number(v.stock),
        })),
      });
      form.reset();
      dialog.current?.close();
      toast.success('Saved as a draft');
      onAdded();
    } catch (err) {
      setError(messageFrom(err, 'The product didn’t save. Try again.'));
    }
  };

  return (
    <>
      <button onClick={() => dialog.current?.showModal()} className="btn btn-main">Add a product</button>
      <dialog ref={dialog} aria-labelledby="new-product" className="w-full max-w-xl rounded-xl p-0 text-navy backdrop:bg-navy/60">
        <form onSubmit={submit} className="grid gap-4 p-7 sm:grid-cols-2">
          <h2 id="new-product" className="text-2xl font-bold sm:col-span-2">Add a product</h2>
          {error && <p role="alert" className="notice sm:col-span-2">{error}</p>}
          <label className="sm:col-span-2"><span className="label">Name</span><input name="name" required maxLength={120} className="field" /></label>
          <label className="sm:col-span-2"><span className="label">Description</span><textarea name="description" required rows={3} className="field" /></label>
          <label><span className="label">For</span><select name="gender" className="field"><option>Women</option><option>Men</option><option>Kids</option></select></label>
          <label><span className="label">Colour</span><input name="color" required className="field" /></label>
          <label><span className="label">Price (₹)</span><input name="price" type="number" min={1} step="0.01" required className="field" /></label>
          <label><span className="label">Price before discount (₹)</span><input name="mrp" type="number" min={1} step="0.01" className="field" /></label>
          <label><span className="label">Sizes, separated by commas</span><input name="sizes" required defaultValue="S, M, L, XL" className="field" /></label>
          <label><span className="label">Stock of each size</span><input name="stock" type="number" min={0} step={1} required defaultValue={10} className="field" /></label>
          <label className="sm:col-span-2"><span className="label">Picture address</span><input name="image" placeholder="https://" className="field" /></label>
          <div className="flex justify-end gap-3 sm:col-span-2">
            <button type="button" onClick={() => dialog.current?.close()} className="btn hover:bg-sky">Cancel</button>
            <button className="btn btn-main">Save as draft</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default function AdminDashboard() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [stats, setStats] = useState<{ sales: number; paidOrders: number; ordersToday: number } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([api.get('/admin/products'), api.get('/admin/stats')])
      .then(([p, s]) => { setProducts(p.data); setStats(s.data); })
      .catch((e) => setError(messageFrom(e, 'The dashboard didn’t load. Refresh the page to try again.')));
  }, []);
  useEffect(load, [load]);

  const setStatus = async (product: Product) => {
    const status = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.put(`/admin/product/${product.id}/status`, { status });
      setProducts((all) => all && all.map((p) => (p.id === product.id ? { ...p, status } : p)));
    } catch (e) {
      toast.error(messageFrom(e, 'That didn’t save. Try again.'));
    }
  };

  if (error) return <p role="alert" className="notice">{error}</p>;
  if (!products || !stats) return <p role="status" className="text-slate">Loading…</p>;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">{formatPrice(stats.sales)} in paid orders</h1>
          <p className="mt-1 text-slate">{stats.paidOrders} paid {stats.paidOrders === 1 ? 'order' : 'orders'} in total, {stats.ordersToday} today</p>
        </div>
        <NewProduct onAdded={load} />
      </div>
      <h2 className="mb-1 text-xl font-bold">Products and stock</h2>
      <p className="mb-4 text-slate">Stock saves when you leave the box, and open product pages update straight away. A red box means fewer than 5 left.</p>
      <ul className="divide-y divide-navy/10 rounded-lg bg-white">
        {products.map((product) => (
          <li key={product.id} className="grid items-center gap-4 p-4 md:grid-cols-[3rem_12rem_1fr_auto]">
            <ProductImage product={product} className="hidden rounded md:block" />
            <div>
              <p className="font-semibold">{product.name}</p>
              <p className="text-slate">{product.gender}, {product.variants[0] && formatPrice(product.variants[0].price)}</p>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">{product.variants.map((v) => <Stock key={v.id} variant={v} />)}</div>
            <div className="flex items-center gap-4">
              <span className={product.status === 'ACTIVE' ? '' : 'text-slate'}>{STATUS[product.status]}</span>
              <button onClick={() => setStatus(product)} className="link min-h-11">{product.status === 'ACTIVE' ? 'Hide' : 'Put in the shop'}</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
