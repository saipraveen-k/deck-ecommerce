'use client';

/* The QR code is a data address made by the server, so next/image has nothing to optimise. */
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { messageFrom } from '@/lib/shop';
import { useAuthStore } from '@/store/useAuthStore';

export default function AdminLogin() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const [loginToken, setLoginToken] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const attempt = (work: (values: Record<string, string>) => Promise<void>) => async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setError('');
    setBusy(true);
    try {
      await work(values);
    } catch (err) {
      setError(messageFrom(err, 'We couldn’t sign you in. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const checkPassword = attempt(async (values) => {
    const { data } = await api.post('/auth/admin-login', values);
    if (data.step === '2fa_setup_needed') {
      const setup = await api.post('/auth/admin-2fa-setup', { loginToken: data.loginToken });
      setQrCode(setup.data.qrCode);
      setSecret(setup.data.secret);
    }
    setLoginToken(data.loginToken);
  });

  const checkCode = attempt(async ({ code }) => {
    const { data } = await api.post('/auth/admin-verify', { loginToken, token: code.replace(/\s/g, '') });
    login(data.user);
    router.push('/admin/dashboard');
  });

  return (
    <div className="grid min-h-screen place-items-center bg-navy p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-7 sm:p-9">
        <h1 className="title mb-5">Deck admin</h1>
        {error && <p role="alert" className="notice mb-5">{error}</p>}
        {!loginToken ? (
          <form key="password" onSubmit={checkPassword} className="space-y-5">
            <label className="block"><span className="label">Email</span><input name="email" type="email" autoComplete="username" required className="field" /></label>
            <label className="block"><span className="label">Password</span><input name="password" type="password" autoComplete="current-password" required className="field" /></label>
            <button disabled={busy} className="btn btn-main w-full">Continue</button>
          </form>
        ) : (
          <form key="code" onSubmit={checkCode} className="space-y-5">
            {qrCode && (
              <div>
                <p>Scan this with an authenticator app. You’ll need a code from the app every time you sign in.</p>
                <img src={qrCode} alt="QR code for your authenticator app" className="my-4 w-48" />
                <p className="break-all text-slate">Can’t scan it? Type this key into the app: {secret}</p>
              </div>
            )}
            <label className="block"><span className="label">6-digit code from your app</span><input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus className="field text-xl tracking-widest" /></label>
            <button disabled={busy} className="btn btn-main w-full">Sign in</button>
            <button type="button" onClick={() => { setLoginToken(''); setQrCode(''); setError(''); }} className="link min-h-11">Start again</button>
          </form>
        )}
      </div>
    </div>
  );
}
