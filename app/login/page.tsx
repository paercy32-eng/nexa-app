'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const COUNTRIES = [
  { code: 'UG', name: 'Uganda', dial: '+256', flag: '🇺🇬' },
];

function LoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [countryCode, setCountryCode] = useState('UG');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: `${selectedCountry.dial}${phone.replace(/^0+/, '')}`,
          password,
        }),
      });

      const text = await res.text();
      try {
        const data = JSON.parse(text);
        if (!res.ok) {
          setError(data.error || 'Login failed');
        } else {
          router.replace('/');
          router.refresh();
        }
      } catch {
        setError(`Server error (Status ${res.status}). Please try again.`);
      }
    } catch (err: any) {
      setError(err.message || 'Network error.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen flex flex-col justify-center items-center px-4 py-8 overflow-hidden bg-[#0a0705] selection:bg-amber-400/30">

      {/* Ambient CSS glow */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(251,191,36,0.22),transparent_55%)] z-0" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_85%_85%,rgba(217,119,6,0.12),transparent_45%)] z-0" />

      <div className="relative z-10 w-full max-w-md">

        {/* Brand Header */}
        <div className="flex flex-col items-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-600 border border-amber-200/40 flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.35)] mb-3">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-black">
              <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
              <circle cx="8.5" cy="9" r="1.1" fill="currentColor" />
              <circle cx="15.5" cy="9" r="1.1" fill="currentColor" />
              <circle cx="12" cy="12" r="1.1" fill="currentColor" />
              <circle cx="8.5" cy="15" r="1.1" fill="currentColor" />
              <circle cx="15.5" cy="15" r="1.1" fill="currentColor" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-white tracking-[0.2em] uppercase">
            NUVITA
          </h1>
          <p className="text-[10px] text-amber-400 font-black tracking-[0.3em] uppercase mt-1">
            Premium Biscuits
          </p>
        </div>

        {/* Switcher Pill */}
        <div className="grid grid-cols-2 bg-[#14100c] border border-amber-400/20 rounded-2xl p-1 mb-4">
          <span className="py-2.5 rounded-xl text-center text-[11px] font-black uppercase tracking-widest bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-[0_0_15px_rgba(251,191,36,0.3)]">
            Login
          </span>
          <Link
            href="/register"
            className="py-2.5 rounded-xl text-center text-[11px] font-black uppercase tracking-widest text-zinc-400 hover:text-amber-300 transition"
          >
            Create Account
          </Link>
        </div>

        {/* Ticket Card */}
        <div className="relative bg-[#14100c] border border-amber-400/25 rounded-[2rem] p-5 shadow-[0_25px_60px_rgba(0,0,0,0.85)]">
          <div className="absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />

          <div className="mb-5">
            <h2 className="text-xl font-black text-white tracking-tight">Welcome Back</h2>
            <p className="text-[11px] text-zinc-500 mt-0.5">Sign in to your Nuvita account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Phone */}
            <div>
              <label className="block text-[9px] text-amber-400/90 font-black mb-1.5 uppercase tracking-[0.18em]">
                Phone Number
              </label>
              <div className="flex items-center bg-[#0c0906] border border-white/10 rounded-2xl focus-within:border-amber-400 transition overflow-hidden">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="bg-transparent pl-3.5 pr-2 py-3.5 text-amber-400 font-black focus:outline-none text-xs appearance-none cursor-pointer border-r border-white/10"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="text-black bg-white">
                      {c.dial}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').replace(/^0+/, ''))}
                  placeholder="7XX XXX XXX"
                  className="w-full bg-transparent px-3.5 py-3.5 text-white placeholder-zinc-600 focus:outline-none text-sm font-semibold"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[9px] text-zinc-400 font-black mb-1.5 uppercase tracking-[0.18em]">
                Password
              </label>
              <div className="relative flex items-center bg-[#0c0906] border border-white/10 rounded-2xl focus-within:border-amber-400 transition">
                <div className="pl-3.5 text-amber-400/80">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent px-3.5 py-3.5 text-white placeholder-zinc-600 focus:outline-none pr-11 text-sm font-semibold"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-zinc-500 hover:text-amber-400 transition"
                >
                  {showPassword ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-[11px] text-red-300 bg-red-500/15 rounded-xl px-4 py-3 border border-red-500/30 text-center font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-black py-3.5 rounded-2xl active:scale-[0.98] transition text-xs mt-1 shadow-[0_0_25px_rgba(251,191,36,0.35)] tracking-[0.18em] uppercase flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-4 h-4 rounded-full border-2 border-black/40 border-t-black animate-spin" />
              ) : (
                <>
                  Sign In
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/5 text-center text-xs text-zinc-400">
            New here?{' '}
            <Link href="/register" className="text-amber-400 font-black hover:text-amber-300 transition">
              Create Account
            </Link>
          </div>
        </div>

        <p className="text-center text-[9px] text-zinc-600 font-bold uppercase tracking-[0.2em] mt-5">
          Nuvita Premium Biscuits · Secure Access
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0705]">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}