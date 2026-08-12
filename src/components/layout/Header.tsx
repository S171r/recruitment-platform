'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Search, Bell, ChevronDown, LogOut, Settings, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  sidebarCollapsed: boolean;
}

const QUICK_LINKS = [
  { label: 'Dashboard',    href: '/',             icon: '👑', category: 'Pages' },
  { label: 'Candidates',   href: '/candidates',   icon: '👥', category: 'Pages' },
  { label: 'Jobs',         href: '/jobs',         icon: '💼', category: 'Pages' },
  { label: 'Emails',       href: '/emails',       icon: '📧', category: 'Pages' },
  { label: 'AI Analysis',  href: '/ai-analysis',  icon: '🧠', category: 'Pages' },
  { label: 'Reports',      href: '/reports',      icon: '📊', category: 'Pages' },
  { label: 'Interviews',   href: '/interviews',   icon: '📅', category: 'Pages' },
  { label: 'Settings',     href: '/settings',     icon: '⚙️', category: 'Pages' },
];

export default function Header({ sidebarCollapsed }: HeaderProps) {
  const { user, logout, token } = useAuth();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [cmdIdx, setCmdIdx] = useState(0);
  const cmdRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [candidates, setCandidates] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const sidebarWidth = sidebarCollapsed ? 68 : 256;

  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: async () => {
      const res = await fetch('/api/notifications', { headers: { Authorization: `Bearer ${token}` } });
      const d = await res.json();
      return d?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  const unreadCount = notifData?.unreadCount || 0;

  // Toggle Command Palette (Ctrl + K)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
        setCmdQuery('');
        setCmdIdx(0);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Autofocus input
  useEffect(() => {
    if (cmdOpen) setTimeout(() => cmdRef.current?.focus(), 50);
  }, [cmdOpen]);

  // Click outside profile dropdown
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Fetch candidates based on search query
  useEffect(() => {
    if (!cmdQuery || cmdQuery.trim().length < 2) {
      setCandidates([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const delayDebounce = setTimeout(() => {
      fetch(`/api/candidates?limit=5&search=${encodeURIComponent(cmdQuery)}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(json => {
          if (json.success && json.data) {
            setCandidates(json.data.candidates || []);
          }
        })
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 300); // 300ms debounce

    return () => clearTimeout(delayDebounce);
  }, [cmdQuery, token]);

  const filteredPages = QUICK_LINKS.filter(l =>
    !cmdQuery || l.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  // Combine static pages and candidates results
  const allResults = [
    ...filteredPages.map(p => ({
      ...p,
      type: 'page',
      sublabel: p.href,
    })),
    ...candidates.map(c => ({
      label: c.name,
      href: `/candidates/${c._id}`,
      icon: '👤',
      category: 'Candidates',
      sublabel: `${c.primaryTechnology} · ${c.email || ''}`,
      type: 'candidate',
    })),
  ];

  const handleCmdKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCmdIdx(i => Math.min(i + 1, allResults.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCmdIdx(i => Math.max(i - 0, 0));
    }
    if (e.key === 'Enter' && allResults[cmdIdx]) {
      router.push(allResults[cmdIdx].href);
      setCmdOpen(false);
    }
  };

  return (
    <>
      {/* Top Header Bar */}
      <motion.header
        animate={{ left: sidebarWidth }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 right-0 z-40 flex items-center px-6 h-[60px]"
        style={{
          background: 'rgba(240, 246, 250, 0.9)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Command Palette Trigger */}
        <button
          onClick={() => { setCmdOpen(true); setCmdQuery(''); setCmdIdx(0); }}
          className="flex items-center justify-between gap-3 rounded-xl text-[13.5px] transition-all shadow-sm w-full max-w-[280px]"
          style={{
            padding: '8px 16px',
            background: '#FFFFFF',
            border: '1px solid var(--border)',
            color: 'var(--text-secondary)',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--gold-primary)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)';
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search size={14} className="text-sky-600 flex-shrink-0" />
            <span className="hidden sm:block font-medium truncate">Search platform...</span>
          </div>
          <span
            className="hidden sm:flex items-center gap-0.5 text-[10px] font-mono rounded-md font-bold flex-shrink-0"
            style={{ padding: '3px 8px', background: 'var(--gold-light)', color: 'var(--gold-dark)', border: '1px solid var(--border)' }}
          >
            <span>Ctrl</span>
            <span>K</span>
          </span>
        </button>

        <div className="flex-1" />

        <div className="flex items-center gap-3">
          {/* Notifications */}
          <Link href="/notifications">
            <button
              className="relative p-2.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-sky-100/50 transition-all"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span
                  className="absolute top-1 right-1 w-4 h-4 rounded-full text-white flex items-center justify-center font-bold"
                  style={{ background: '#BE123C', fontSize: '9px' }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </Link>

          {/* Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              onClick={() => setProfileOpen(o => !o)}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-sky-100/50 transition-all"
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-extrabold text-white flex-shrink-0 shadow-sm"
                style={{ background: 'linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-hover) 100%)' }}
              >
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <span className="text-[13.5px] font-bold text-slate-900 hidden md:block">
                {user?.name}
              </span>
              <ChevronDown
                size={14}
                className="text-slate-500 hidden md:block transition-transform"
                style={{ transform: profileOpen ? 'rotate(180deg)' : 'rotate(0)' }}
              />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-12 w-60 rounded-xl overflow-hidden z-50 shadow-xl"
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <div className="border-b border-sky-100 bg-sky-50/30" style={{ padding: '12px 16px' }}>
                    <p className="text-[14px] font-bold text-slate-900">{user?.name}</p>
                    <p className="text-[12px] font-medium text-slate-500 mt-0.5">{user?.email}</p>
                  </div>
                  <div className="space-y-1" style={{ padding: '8px' }}>
                    <Link href="/settings">
                      <button
                        className="w-full flex items-center gap-3 text-[13px] font-semibold rounded-lg text-slate-700 hover:text-slate-900 hover:bg-sky-50 transition-colors"
                        style={{ padding: '8px 12px' }}
                      >
                        <Settings size={15} /> Settings
                      </button>
                    </Link>
                    <button
                      onClick={logout}
                      className="w-full flex items-center gap-3 text-[13px] font-semibold rounded-lg text-rose-700 hover:bg-rose-50 transition-colors"
                      style={{ padding: '8px 12px' }}
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.header>

      {/* Command Palette Modal */}
      <AnimatePresence>
        {cmdOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="cmd-backdrop"
            onClick={() => setCmdOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="cmd-panel mx-4"
              onClick={e => e.stopPropagation()}
            >
              {/* Input */}
              <div
                className="flex items-center gap-3 px-5"
                style={{ borderBottom: '1px solid var(--border)' }}
              >
                <Search size={18} className="text-sky-600 flex-shrink-0" />
                <input
                  ref={cmdRef}
                  className="cmd-input"
                  placeholder="Search pages, candidates, jobs..."
                  value={cmdQuery}
                  onChange={e => { setCmdQuery(e.target.value); setCmdIdx(0); }}
                  onKeyDown={handleCmdKey}
                />
                <button onClick={() => setCmdOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X size={16} />
                </button>
              </div>

              {/* Results */}
              <div className="p-2 max-h-[380px] overflow-y-auto">
                {allResults.length > 0 ? (
                  <div className="space-y-3">
                    {/* Pages Section */}
                    {filteredPages.length > 0 && (
                      <div>
                        <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400">
                          Pages
                        </div>
                        {allResults.filter(r => r.type === 'page').map((item, i) => {
                          const isActive = i === cmdIdx;
                          return (
                            <Link key={item.href} href={item.href} onClick={() => setCmdOpen(false)}>
                              <div
                                className={`cmd-item ${isActive ? 'active' : ''}`}
                                onMouseEnter={() => setCmdIdx(i)}
                              >
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-sky-50 text-base flex-shrink-0">
                                  {item.icon}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13.5px] font-bold text-slate-900 leading-snug">{item.label}</div>
                                  <div className="text-[11.5px] font-semibold text-slate-400 truncate">{item.sublabel}</div>
                                </div>
                                <ChevronRight size={14} className={`text-slate-400 transition-transform ${isActive ? 'translate-x-1 text-sky-600' : ''}`} />
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}

                    {/* Candidates Section */}
                    {candidates.length > 0 && (
                      <div>
                        <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-slate-400 border-t border-sky-100 mt-2 pt-3">
                          Candidates
                        </div>
                        {candidates.map((c, i) => {
                          const idx = filteredPages.length + i;
                          const isActive = idx === cmdIdx;
                          const href = `/candidates/${c._id}`;
                          return (
                            <Link key={c._id} href={href} onClick={() => setCmdOpen(false)}>
                              <div
                                className={`cmd-item ${isActive ? 'active' : ''}`}
                                onMouseEnter={() => setCmdIdx(idx)}
                              >
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-50 text-base flex-shrink-0">
                                  👤
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13.5px] font-bold text-slate-900 leading-snug">{c.name}</div>
                                  <div className="text-[11.5px] font-semibold text-emerald-600 truncate">
                                    {c.primaryTechnology} · {c.email || ''}
                                  </div>
                                </div>
                                <ChevronRight size={14} className={`text-slate-400 transition-transform ${isActive ? 'translate-x-1 text-emerald-600' : ''}`} />
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-10 text-center text-slate-400">
                    <p className="text-[13.5px] font-medium">
                      {searching ? 'Searching candidate profiles...' : `No results found for "${cmdQuery}"`}
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
