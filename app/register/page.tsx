'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

const COUNTRIES = [
  { code: 'UG', name: 'Uganda', dial: '+256', currency: 'UGX', flag: '🇺🇬' },
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [countryCode, setCountryCode] = useState('UG');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedCountry = COUNTRIES.find(c => c.code === countryCode) || COUNTRIES[0];

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) setReferralCode(ref.toUpperCase());
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: `${selectedCountry.dial}${phone.replace(/^0+/, '')}`,
          password,
          confirmPassword,
          referralCode: referralCode.trim() || undefined,
          country: selectedCountry.code,
          currency: selectedCountry.currency,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed. Please try again.');
      } else {
        router.replace('/');
        router.refresh();
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen flex flex-col justify-center items-center px-5 py-10 overflow-hidden bg-[#0a0705] selection:bg-amber-400/30">

      {/* Full-screen background */}
      <img
        src="/nuvita-logo.png"
        alt="Nuvita"
        className="fixed inset-0 w-full h-full object-cover z-0 opacity-90"
      />

      {/* Dark overlay + amber glows */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black z-[1]" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(251,191,36,0.18),transparent_45%)] z-[2]" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(251,191,36,0.12),transparent_50%)] z-[2]" />
      <div className="fixed top-10 -left-10 w-40 h-40 bg-amber-400/20 blur-3xl rounded-full z-[2] animate-pulse" />
      <div className="fixed bottom-10 -right-10 w-52 h-52 bg-amber-400/15 blur-3xl rounded-full z-[2]" />

      <div className="relative z-10 w-full max-w-md">

        {/* Brand */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/30 rounded-full px-4 py-1.5 mb-4 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-[10px] font-black tracking-[0.25em] text-amber-400 uppercase">
              Premium Biscuits
            </span>
          </div>
          <h1 className="text-5xl font-black text-white tracking-[0.15em] drop-shadow-[0_0_30px_rgba(251,191,36,0.45)]">
            NUVITA
          </h1>
        </div>

        {/* Glass Card */}
        <div className="relative bg-black/55 backdrop-blur-2xl border border-amber-400/25 rounded-3xl p-6 shadow-[0_0_60px_rgba(251,191,36,0.12)]">
          <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />

          <h2 className="text-2xl font-black text-white tracking-tight mb-6">Create Account</h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Phone */}
            <div>
              <label className="block text-[10px] text-zinc-400 font-bold mb-1.5 uppercase tracking-[0.15em]">
                Phone Number
              </label>
              <div className="flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)] transition overflow-hidden">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="bg-transparent pl-4 pr-2 py-4 text-amber-400 font-black focus:outline-none text-sm appearance-none cursor-pointer border-r border-white/10"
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
                  placeholder="Enter Username Number"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-500 focus:outline-none text-sm font-medium"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10px] text-zinc-400 font-bold mb-1.5 uppercase tracking-[0.15em]">
                Password
              </label>
              <div className="relative flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)] transition">
                <div className="pl-4 text-amber-400/80">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-500 focus:outline-none pr-12 text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 text-zinc-500 hover:text-amber-400 transition"
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-[10px] text-zinc-400 font-bold mb-1.5 uppercase tracking-[0.15em]">
                Confirm Password
              </label>
              <div className="relative flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)] transition">
                <div className="pl-4 text-amber-400/80">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-500 focus:outline-none pr-12 text-sm font-medium"
                  required
                />
              </div>
            </div>

            {/* Referral */}
            <div>
              <label className="block text-[10px] text-zinc-400 font-bold mb-1.5 uppercase tracking-[0.15em]">
                Invitation Code (Optional)
              </label>
              <div className="flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-amber-400 focus-within:shadow-[0_0_0_3px_rgba(251,191,36,0.12)] transition">
                <div className="pl-4 text-amber-400/80">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 12 20 22 4 22 4 12"></polyline>
                    <rect x="2" y="7" width="20" height="5"></rect>
                    <line x1="12" y1="22" x2="12" y2="7"></line>
                    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path>
                    <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>
                  </svg>
                </div>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="Enter invitation code"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-500 focus:outline-none text-sm font-medium uppercase"
                />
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
              className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-black py-4 rounded-2xl active:scale-[0.98] transition text-sm mt-2 shadow-[0_0_30px_rgba(251,191,36,0.45)] tracking-[0.15em] uppercase"
            >
              {loading ? 'REGISTERING…' : 'REGISTER'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-zinc-300 font-medium">
            Already have an account?{' '}
            <Link href="/login" className="text-amber-400 font-bold hover:text-amber-300 transition">
              Log In
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0705]">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}