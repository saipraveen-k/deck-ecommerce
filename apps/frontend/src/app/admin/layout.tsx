'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore, useSession } from '@/store/useAuthStore';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { ready, user } = useSession();
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (ready && !isAdmin) router.push('/deck-control');
  }, [ready, isAdmin, router]);

  if (!isAdmin) return null;

  const signOut = async () => {
    await api.post('/auth/logout').catch(() => {});
    logout();
  };

  return (
    <div className="min-h-screen bg-mist">
      <header className="bg-navy text-white">
        <div className="wrap flex items-center justify-between py-4">
          <p className="text-xl font-extrabold" style={{ fontStretch: '125%' }}>Deck admin</p>
          <nav className="flex gap-5">
            <Link href="/" className="underline-offset-4 hover:underline">Open the shop</Link>
            <button onClick={signOut} className="underline-offset-4 hover:underline">Sign out</button>
          </nav>
        </div>
      </header>
      <div className="wrap py-8">{children}</div>
    </div>
  );
}
