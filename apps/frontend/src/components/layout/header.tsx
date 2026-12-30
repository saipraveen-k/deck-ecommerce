'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, ShoppingBag, User } from 'lucide-react';
import { countItems, useCart } from '@/store/cart';
import { useSession } from '@/store/useAuthStore';

const DEPARTMENTS = ['Women', 'Men', 'Kids'];

function Departments() {
  const current = useSearchParams().get('for');
  return (
    <nav aria-label="Departments" className="flex gap-1">
      {DEPARTMENTS.map((name) => (
        <Link
          key={name}
          href={`/?for=${name}`}
          aria-current={current === name ? 'page' : undefined}
          className="rounded-full px-3 py-2 font-medium hover:bg-sky aria-[current]:bg-navy aria-[current]:text-white"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}

function SearchBox() {
  const router = useRouter();
  const term = useSearchParams().get('q') ?? '';
  return (
    <form
      key={term}
      role="search"
      className="relative w-full md:w-64"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get('q')).trim();
        router.push(q ? `/?q=${encodeURIComponent(q)}` : '/');
      }}
    >
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
      <input name="q" type="search" defaultValue={term} aria-label="Search products" placeholder="Search products" className="field h-11 rounded-full py-0 pl-9" />
    </form>
  );
}

export function Header() {
  const { signedIn, user } = useSession();
  const { items, refresh, clear } = useCart();
  const pathname = usePathname();
  const count = countItems(items);

  useEffect(() => {
    if (signedIn) refresh().catch(() => {});
    else clear();
  }, [signedIn, refresh, clear]);

  if (pathname.startsWith('/admin') || pathname === '/deck-control') return null;

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_#0A246322]">
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
        <Link href="/" className="order-1 text-3xl font-extrabold leading-none tracking-tight" style={{ fontStretch: '125%' }}>
          Deck
        </Link>
        <div className="order-4 -ml-3 md:order-2 md:ml-0">
          <Suspense><Departments /></Suspense>
        </div>
        <div className="order-5 w-full md:order-3 md:ml-auto md:w-auto">
          <Suspense><SearchBox /></Suspense>
        </div>
        <div className="order-3 ml-auto flex items-center gap-1 md:order-4 md:ml-0">
          <Link href={signedIn ? '/profile' : '/deck-login'} className="flex h-11 items-center gap-2 rounded-full px-3 font-medium hover:bg-sky">
            <User aria-hidden className="h-5 w-5" />
            <span className="max-w-28 truncate">{user ? user.name.split(' ')[0] : 'Sign in'}</span>
          </Link>
          <Link href="/cart" className="flex h-11 items-center gap-2 rounded-full px-3 font-medium hover:bg-sky" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <ShoppingBag aria-hidden className="h-5 w-5" />
            {count > 0 && <span className="min-w-6 rounded-full bg-gold px-1.5 text-center text-sm font-bold leading-6">{count}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
}
