'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['Women', '/?for=Women'], ['Men', '/?for=Men'], ['Kids', '/?for=Kids'], ['Your cart', '/cart'], ['Your orders', '/profile'],
];

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin') || pathname === '/deck-control') return null;

  return (
    <footer className="mt-20 bg-navy text-white">
      <div className="canvas h-4" aria-hidden />
      <div className="wrap flex flex-wrap items-baseline justify-between gap-6 py-10">
        <p className="text-2xl font-extrabold" style={{ fontStretch: '125%' }}>Deck</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {LINKS.map(([name, href]) => (
            <li key={name}><Link href={href} className="underline-offset-4 hover:underline">{name}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
