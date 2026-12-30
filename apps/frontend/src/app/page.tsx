'use client';

import { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { messageFrom, type Product } from '@/lib/shop';
import ProductCard from '@/components/ProductCard';

function Hero() {
  return (
    <section className="canvas sling overflow-hidden">
      <div className="wrap grid items-end gap-x-10 pb-20 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16 lg:pb-28">
        <div className="self-center rounded-xl bg-navy p-7 text-white sm:p-10">
          <h1 className="text-balance text-4xl font-extrabold leading-[1.02] sm:text-5xl lg:text-6xl" style={{ fontStretch: '115%' }}>
            Work clothes that feel like a day off
          </h1>
          <p className="mt-5 max-w-md text-lg text-sky">Shirts, trousers and jackets with room to sit back in. Delivery is free on every order.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/?for=Women" className="btn bg-gold text-navy hover:bg-white">Shop women</Link>
            <Link href="/?for=Men" className="btn bg-white text-navy hover:bg-gold">Shop men</Link>
          </div>
        </div>
        <div className="relative mt-10 hidden h-[26rem] md:block" aria-hidden>
          <Image src="/garments/pleated-trouser.svg" alt="" width={480} height={600} unoptimized priority className="absolute right-0 top-10 h-[92%] w-auto rotate-6" />
          <Image src="/garments/chore-jacket.svg" alt="" width={480} height={600} unoptimized priority className="absolute left-0 top-0 h-full w-auto -rotate-3" />
        </div>
      </div>
    </section>
  );
}

const SORTS = [['', 'Newest first'], ['price_asc', 'Price, low to high'], ['price_desc', 'Price, high to low']];

function Shop() {
  const router = useRouter();
  const params = useSearchParams();
  const gender = params.get('for') ?? '';
  const search = params.get('q') ?? '';
  const sort = params.get('sort') ?? '';
  const query = JSON.stringify({ gender, search, sort });
  const [result, setResult] = useState<{ query: string; products: Product[]; error?: string } | null>(null);

  useEffect(() => {
    let current = true;
    api.get('/products', { params: JSON.parse(query) })
      .then((res) => current && setResult({ query, products: res.data }))
      .catch((e) => current && setResult({ query, products: [], error: messageFrom(e, 'The products didn’t load. Refresh the page to try again.') }));
    return () => { current = false; };
  }, [query]);

  const loading = result?.query !== query;
  const browsing = !gender && !search;
  const title = search ? `Results for “${search}”` : gender || 'Everything in the shop';

  const changeSort = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('sort', value); else next.delete('sort');
    router.replace(`/?${next}`, { scroll: false });
  };

  return (
    <>
      {browsing && <Hero />}
      <section className="wrap pt-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          {browsing ? <h2 className="title">{title}</h2> : <h1 className="title">{title}</h1>}
          <label className="flex items-center gap-2">
            <span className="text-slate">Sort by</span>
            <select value={sort} onChange={(e) => changeSort(e.target.value)} className="field h-11 w-auto py-0 pr-9">
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        {loading && (
          <div role="status" className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            <span className="sr-only">Loading products</span>
            {[1, 2, 3, 4].map((n) => <div key={n} className="aspect-[4/5] animate-pulse rounded-lg bg-mist" />)}
          </div>
        )}
        {!loading && result.error && <p role="alert" className="notice">{result.error}</p>}
        {!loading && !result.error && result.products.length === 0 && (
          <div className="rounded-lg bg-mist p-8">
            <p className="text-lg font-semibold">{search ? 'Nothing matches that search.' : 'Nothing here yet.'}</p>
            <p className="mt-1 text-slate">Try a shorter word, or <Link href="/" className="link">see everything in the shop</Link>.</p>
          </div>
        )}
        {!loading && result.products.length > 0 && (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {result.products.map((product) => <li key={product.id}><ProductCard product={product} /></li>)}
          </ul>
        )}
      </section>
    </>
  );
}

export default function Home() {
  return <Suspense><Shop /></Suspense>;
}
