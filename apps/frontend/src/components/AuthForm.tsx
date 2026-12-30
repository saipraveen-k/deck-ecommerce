'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { messageFrom } from '@/lib/shop';
import { useAuthStore } from '@/store/useAuthStore';

type Mode = 'login' | 'register';

const COPY = {
  login: { title: 'Sign in', button: 'Sign in', busy: 'Signing in…', other: 'New here?', otherHref: '/register', otherLabel: 'Create an account', failed: 'We couldn’t sign you in. Try again.' },
  register: { title: 'Create an account', button: 'Create account', busy: 'Creating your account…', other: 'Already have an account?', otherHref: '/deck-login', otherLabel: 'Sign in', failed: 'We couldn’t create your account. Try again.' },
};

function Form({ mode, onSecret }: { mode: Mode; onSecret?: (password: string) => boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const login = useAuthStore((state) => state.login);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const copy = COPY[mode];

  // Only ever return to a page of this shop
  const wanted = params.get('next') ?? '/';
  const next = /^\/(?![/\\])/.test(wanted) ? wanted : '/';

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (onSecret?.(values.password)) return;
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, values);
      login(data.user);
      router.push(next);
    } catch (err) {
      setError(messageFrom(err, copy.failed));
      setBusy(false);
    }
  };

  return (
    <div className="canvas sling pb-24 pt-10 sm:pt-16">
      <form onSubmit={submit} className="mx-4 max-w-md space-y-5 rounded-xl bg-white p-7 sm:mx-auto sm:p-9">
        <h1 className="title">{copy.title}</h1>
        {error && <p role="alert" className="notice">{error}</p>}
        {mode === 'register' && (
          <label className="block"><span className="label">Full name</span><input name="name" autoComplete="name" required maxLength={200} className="field" /></label>
        )}
        <label className="block"><span className="label">Email</span><input name="email" type="email" autoComplete="email" required className="field" /></label>
        <label className="block">
          <span className="label">Password</span>
          <input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 8 : undefined} className="field" />
          {mode === 'register' && <span className="mt-1 block text-slate">At least 8 characters</span>}
        </label>
        <button disabled={busy} className="btn btn-main w-full">{busy ? copy.busy : copy.button}</button>
        <p className="text-slate">{copy.other} <Link href={`${copy.otherHref}${next === '/' ? '' : `?next=${encodeURIComponent(next)}`}`} className="link">{copy.otherLabel}</Link></p>
      </form>
    </div>
  );
}

export default function AuthForm(props: { mode: Mode; onSecret?: (password: string) => boolean }) {
  return <Suspense><Form {...props} /></Suspense>;
}
