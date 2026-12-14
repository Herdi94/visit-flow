'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { User } from '@/lib/types';
import { Logo } from '@/components/logo';

const DEMO_ACCOUNTS = [
  { username: 'admin', password: 'Admin#2026', role: 'Admin — melihat semua sales' },
  { username: 'rina', password: 'Sales#2026', role: 'Sales — Rina Wulandari' },
  { username: 'budi', password: 'Sales#2026', role: 'Sales — Budi Santoso' },
];

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('expired')) {
      setMessage('Sesi Anda telah berakhir. Silakan login kembali.');
    }
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!username.trim()) next.username = 'Username wajib diisi.';
    if (!password) next.password = 'Password wajib diisi.';
    setErrors(next);
    setMessage(null);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await api<{ user: User }>('/auth/login', { method: 'POST', json: { username: username.trim(), password } });
      window.location.href = '/';
    } catch (err) {
      const apiErr = err as ApiError;
      setErrors(apiErr.fieldErrors ?? {});
      setMessage(apiErr.message);
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <Logo />
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Visit Flow</h1>
            <p className="text-sm text-ink-soft">Rencana & hasil kunjungan tim lapangan</p>
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="rounded-xl border border-line bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-base font-semibold">Masuk ke akun Anda</h2>

          {message && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {message}
            </div>
          )}

          <label className="mb-1 block text-sm font-medium" htmlFor="username">Username</label>
          <input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={Boolean(errors.username)}
            className={inputCls(errors.username)}
          />
          {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username}</p>}

          <label className="mb-1 mt-4 block text-sm font-medium" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            className={inputCls(errors.password)}
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
          >
            {submitting ? 'Memproses…' : 'Masuk'}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-dashed border-line bg-white/60 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Akun demo (data fiktif)</p>
          <ul className="space-y-1.5">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.username}>
                <button
                  type="button"
                  onClick={() => {
                    setUsername(a.username);
                    setPassword(a.password);
                    setErrors({});
                  }}
                  className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-brand-soft"
                >
                  <span className="font-mono font-medium">{a.username}</span>
                  <span className="text-ink-soft"> / {a.password}</span>
                  <span className="block text-xs text-ink-soft">{a.role}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}

function inputCls(error?: string) {
  return `w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 ${
    error ? 'border-red-400 focus:ring-red-100' : 'border-line focus:border-brand focus:ring-brand-soft'
  }`;
}
