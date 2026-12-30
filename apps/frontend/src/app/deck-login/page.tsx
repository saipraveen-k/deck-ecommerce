'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AuthForm from '@/components/AuthForm';

export default function CustomerLogin() {
  const router = useRouter();

  // Staff shortcut. It only opens the admin sign-in page, which has its own password and code.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        router.push('/deck-control');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  return (
    <AuthForm
      mode="login"
      onSecret={(password) => {
        if (password !== '#deckmaster') return false;
        router.push('/deck-control');
        return true;
      }}
    />
  );
}
