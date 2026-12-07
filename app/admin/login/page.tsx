'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed. Please try again.');
      } else {
        router.push('/admin');
        router.refresh();
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#050B14] text-zinc-100 selection:bg-blue-500/30">
      
      {/* Logo and Header */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-900 border border-blue-500/30 rounded-2xl shadow-[0_0_30px_rgba(37,99,235,0.4)] flex items-center justify-center mb-4">
          <span className="text-white font-black text-4xl">V</span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight mb-2">Vaseline Admin</h1>
        <p className="text-zinc-400 text-sm">Sign in to manage your platform</p>
      </div>

      {/* Login Form Card */}
      <div className="w-full max-w-md bg-[#0A1C3A] border border-blue-500/20 rounded-3xl p-6 shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          
          <div>
            <label className="block text-[10px] text-zinc-400 font-bold mb-2 uppercase tracking-widest">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-blue-500 transition"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] text-zinc-400 font-bold mb-2 uppercase tracking-widest">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-white focus:outline-none focus:border-blue-500 transition"
              required
            />
          </div>

          {error && (
            <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-center font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 text-white font-bold py-4 rounded-xl active:scale-[0.98] transition shadow-[0_0_20px_rgba(37,99,235,0.3)] disabled:opacity-50 mt-2"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>

    </main>
  );
}