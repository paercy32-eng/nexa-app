'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const COUNTRIES = [
  { code: 'UG', name: 'Uganda', dial: '+256', flag: '🇺🇬', placeholder: '700123456' },
];

function LoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [countryCode, setCountryCode] = useState('UG');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedCountry = COUNTRIES.find(c => c.code === countryCode) || COUNTRIES[0];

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
    <main className="relative min-h-screen flex flex-col justify-center items-center px-5 py-10 overflow-hidden bg-[#050505] selection:bg-lime-400/30">

      {/* ⚡ Full-screen background image */}
      <img
        src="/file_00000000551882088a4da63051494500.png"
        alt="Spiro"
        className="fixed inset-0 w-full h-full object-cover z-0 opacity-90"
      />

      {/* Dark dramatic overlays */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black z-[1]" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(163,230,53,0.18),transparent_45%)] z-[2]" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(163,230,53,0.12),transparent_50%)] z-[2]" />

      {/* Floating glow orbs */}
      <div className="fixed top-10 -left-10 w-40 h-40 bg-lime-400/20 blur-3xl rounded-full z-[2] animate-pulse" />
      <div className="fixed bottom-10 -right-10 w-52 h-52 bg-lime-400/15 blur-3xl rounded-full z-[2]" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-md">

        {/* Brand Lockup */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-lime-400/10 border border-lime-400/30 rounded-full px-4 py-1.5 mb-4 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.25em] text-lime-400 uppercase">
              Electric Mobility
            </span>
          </div>
          <h1 className="text-5xl font-black text-white tracking-[0.15em] drop-shadow-[0_0_30px_rgba(163,230,53,0.45)]">
            SPIRO
          </h1>
          <p className="text-zinc-300 text-xs mt-3 font-medium">
            Ride. Earn. Repeat.
          </p>
        </div>

        {/* Glass Card */}
        <div className="relative bg-black/55 backdrop-blur-2xl border border-lime-400/25 rounded-3xl p-6 shadow-[0_0_60px_rgba(163,230,53,0.12)]">
          {/* Top highlight line */}
          <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-lime-400/60 to-transparent" />

          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Welcome Back</h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">Sign in to your SPIRO account</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                <polyline points="10 17 15 12 10 7"></polyline>
                <line x1="15" y1="12" x2="3" y2="12"></line>
              </svg>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Phone */}
            <div>
              <label className="block text-[10px] text-zinc-400 font-bold mb-1.5 uppercase tracking-[0.15em]">
                Phone Number
              </label>
              <div className="flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-lime-400 focus-within:shadow-[0_0_0_3px_rgba(163,230,53,0.12)] transition overflow-hidden">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="bg-transparent pl-4 pr-2 py-4 text-lime-400 font-black focus:outline-none text-sm appearance-none cursor-pointer border-r border-white/10"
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
                  placeholder="700 123 456"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-500 focus:outline-none text-sm font-medium tracking-wider"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10px] text-zinc-400 font-bold mb-1.5 uppercase tracking-[0.15em]">
                Password
              </label>
              <div className="relative flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-lime-400 focus-within:shadow-[0_0_0_3px_rgba(163,230,53,0.12)] transition">
                <div className="pl-4 text-lime-400/80">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-500 focus:outline-none pr-12 text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 text-zinc-500 hover:text-lime-400 transition"
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-[11px] text-red-300 bg-red-500/15 rounded-xl px-4 py-3 border border-red-500/30 text-center font-medium backdrop-blur-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-lime-400 to-lime-500 hover:from-lime-300 hover:to-lime-400 text-black font-black py-4 rounded-2xl active:scale-[0.98] transition text-sm mt-2 shadow-[0_0_30px_rgba(163,230,53,0.45)] tracking-[0.15em] uppercase"
            >
              {loading ? 'Signing in…' : 'Login'}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
              <span className="bg-black/60 px-3 text-zinc-500">or</span>
            </div>
          </div>

          <Link
            href="/register"
            className="block w-full text-center border border-lime-400/30 bg-lime-400/5 hover:bg-lime-400/10 text-lime-300 font-bold py-3.5 rounded-2xl text-xs uppercase tracking-widest transition"
          >
            Create New Account
          </Link>
        </div>

        {/* Feature strip */}
        <div className="mt-5 flex items-center justify-center gap-5 text-[10px] text-zinc-400 font-semibold tracking-wider uppercase">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400" /> Fast Payouts
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400" /> Daily Earnings
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400" /> 24/7 Support
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#050505]">
          <div className="w-8 h-8 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}