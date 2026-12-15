'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

const COUNTRIES = [
  { code: 'UG', name: 'Uganda', dial: '+256', currency: 'UGX', flag: '🇺🇬', placeholder: '700123456' },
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
    <main className="relative min-h-screen flex flex-col justify-center items-center px-5 py-10 overflow-hidden bg-[#050505] selection:bg-lime-400/30">
      
      {/* ⚡ Full-screen SPIRO Background Image */}
      <img
        src="/file_00000000551882088a4da63051494500.png"
        alt="Spiro Background"
        className="fixed inset-0 w-full h-full object-cover z-0"
      />

      {/* Dark glass gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/85 z-[1]" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-md">
        
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="text-[11px] font-black tracking-[0.3em] text-lime-400 uppercase mb-1">
            Electric Mobility
          </div>
          <h1 className="text-4xl font-black text-white tracking-widest drop-shadow-[0_0_20px_rgba(163,230,53,0.4)]">
            SPIRO
          </h1>
        </div>

        {/* Transparent Glass Card */}
        <div className="bg-black/40 backdrop-blur-lg border border-lime-400/25 rounded-3xl p-6 shadow-2xl">
          <h2 className="text-2xl font-black text-white tracking-tight mb-6">Create Account</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center bg-white/5 backdrop-blur-md border border-lime-400/25 rounded-2xl focus-within:border-lime-400 transition overflow-hidden">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="bg-transparent pl-4 pr-2 py-4 text-lime-400 font-bold focus:outline-none text-sm appearance-none cursor-pointer border-r border-lime-400/25"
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
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-400 focus:outline-none text-sm font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <div className="relative flex items-center bg-white/5 backdrop-blur-md border border-lime-400/25 rounded-2xl focus-within:border-lime-400 transition">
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
                  placeholder="Enter password"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-400 focus:outline-none pr-12 text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 text-zinc-400 hover:text-white transition"
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div>
              <div className="relative flex items-center bg-white/5 backdrop-blur-md border border-lime-400/25 rounded-2xl focus-within:border-lime-400 transition">
                <div className="pl-4 text-lime-400/80">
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
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-400 focus:outline-none pr-12 text-sm font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center bg-white/5 backdrop-blur-md border border-lime-400/25 rounded-2xl focus-within:border-lime-400 transition">
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="Invitation Code (Optional)"
                  className="w-full bg-transparent px-4 py-4 text-white placeholder-zinc-400 focus:outline-none text-sm font-medium"
                />
              </div>
            </div>

            {error && (
              <div className="text-[11px] text-red-300 bg-red-500/20 rounded-xl px-4 py-3 border border-red-500/30 text-center font-medium backdrop-blur-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-lime-400 to-lime-500 hover:from-lime-300 hover:to-lime-400 text-black font-black py-4 rounded-full active:scale-[0.98] transition text-sm mt-2 shadow-[0_0_25px_rgba(163,230,53,0.4)] tracking-widest"
            >
              {loading ? 'REGISTERING…' : 'REGISTER'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-zinc-300 font-medium">
            Already have an account?{' '}
            <Link href="/login" className="text-lime-400 font-bold hover:text-lime-300 transition">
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
        <div className="min-h-screen flex items-center justify-center bg-[#050505]">
          <div className="w-8 h-8 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}