'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Zap, Mail, Lock, User, Building2, AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', department: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, role: 'ADMIN' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      localStorage.setItem('auth_token', data.data.token);
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: '#09090E' }}
    >
      {/* Ambient glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute -top-40 right-0 w-[600px] h-[600px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.05) 0%, transparent 70%)' }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-[400px] relative"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
            style={{
              background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
              boxShadow: '0 0 40px rgba(99,102,241,0.4)',
            }}
          >
            <Zap size={22} className="text-white" />
          </motion.div>
          <h1 className="text-[22px] font-bold text-white tracking-tight">Get started</h1>
          <p className="text-[13px] mt-1" style={{ color: '#52525E' }}>Create your RecruitAI admin account</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-6"
          style={{
            background: 'rgba(17,17,24,0.8)',
            border: '1px solid rgba(255,255,255,0.07)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: '#8B8B9A' }}>Full name</label>
              <div className="relative">
                <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#52525E' }} />
                <input
                  type="text" value={form.name} onChange={set('name')}
                  placeholder="Sagar Gullipilli" required
                  className="input pl-10" style={{ fontSize: 13 }}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: '#8B8B9A' }}>Work email</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#52525E' }} />
                <input
                  type="email" value={form.email} onChange={set('email')}
                  placeholder="sagar@company.com" required
                  className="input pl-10" style={{ fontSize: 13 }}
                />
              </div>
            </div>

            {/* Department */}
            <div>
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: '#8B8B9A' }}>Department</label>
              <div className="relative">
                <Building2 size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#52525E' }} />
                <input
                  type="text" value={form.department} onChange={set('department')}
                  placeholder="Human Resources"
                  className="input pl-10" style={{ fontSize: 13 }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: '#8B8B9A' }}>Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#52525E' }} />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={form.password} onChange={set('password')}
                  placeholder="Min. 8 characters" required minLength={8}
                  className="input pl-10 pr-10" style={{ fontSize: 13 }}
                />
                <button
                  type="button" onClick={() => setShowPwd(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: '#52525E' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#8B8B9A')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#52525E')}
                >
                  {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[12px]"
                style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)', color: '#F43F5E' }}
              >
                <AlertCircle size={13} className="flex-shrink-0" />
                {error}
              </motion.div>
            )}

            <button
              type="submit" disabled={loading}
              className="btn btn-primary w-full justify-center text-[14px] py-3 mt-2"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="spinner" style={{ width: 16, height: 16 }} />
                  Creating account…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Create account <ArrowRight size={15} />
                </span>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[12px] mt-5" style={{ color: '#52525E' }}>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold" style={{ color: '#818CF8' }}>
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
