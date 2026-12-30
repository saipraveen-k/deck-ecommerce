'use client';

import { Toaster } from 'react-hot-toast';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster position="bottom-center" toastOptions={{ duration: 3500, style: { background: '#0A2463', color: '#fff' } }} />
    </>
  );
}
