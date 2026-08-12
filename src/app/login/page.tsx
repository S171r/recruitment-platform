'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Zap, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: '#0F1117' }}
    >
      {/* Subtle accent glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px]"
          style={{ background: 'radial-gradient(ellipse, rgba(90,108,246,0.06) 0%, transparent 70%)' }}
        />
      </div>


      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-[380px] relative"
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
          <h1 className="text-[22px] font-bold text-white tracking-tight">Welcome back</h1>
          <p className="text-[13px] mt-1" style={{ color: '#52525E' }}>Sign in to RecruitAI Platform</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-6"
          style={{
            background: '#171B26',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 16px 48px rgba(0,0,0,0.4)',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: '#8B8B9A' }}>
                Email address
              </label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#52525E' }} />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="input pl-10"
                  style={{ fontSize: 13 }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-[12px] font-semibold mb-1.5 block" style={{ color: '#8B8B9A' }}>
                Password
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#52525E' }} />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="input pl-10 pr-10"
                  style={{ fontSize: 13 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(s => !s)}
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
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full justify-center text-[14px] py-3 mt-2"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="spinner" style={{ width: 16, height: 16 }} />
                  Signing in…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Sign in <ArrowRight size={15} />
                </span>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[12px] mt-5" style={{ color: '#52525E' }}>
          New to RecruitAI?{' '}
          <Link href="/register" className="font-semibold transition-colors" style={{ color: '#818CF8' }}
            onMouseEnter={(e: any) => (e.currentTarget.style.color = '#6366F1')}
            onMouseLeave={(e: any) => (e.currentTarget.style.color = '#818CF8')}
          >
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
