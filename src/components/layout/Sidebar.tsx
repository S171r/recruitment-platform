'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, Briefcase, UserCheck, Mail, Brain,
  Calendar, BarChart3, Bell, Settings, LogOut, ChevronLeft,
  ChevronRight, Crown, MailOpen
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const NAV = [
  { href: '/',              label: 'Dashboard',     icon: LayoutDashboard },
  { href: '/candidates',    label: 'Candidates',    icon: Users },
  { href: '/jobs',          label: 'Jobs',          icon: Briefcase },
  { href: '/recruiters',    label: 'Recruiters',    icon: UserCheck },
  { href: '/emails',        label: 'Emails',        icon: Mail },
  { href: '/mail',          label: 'Mail Center',   icon: MailOpen },
  { href: '/ai-analysis',   label: 'AI Analysis',   icon: Brain },
  { href: '/interviews',    label: 'Interviews',    icon: Calendar },
  { href: '/reports',       label: 'Reports',       icon: BarChart3 },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings',      label: 'Settings',      icon: Settings },
];

interface SidebarProps { collapsed: boolean; onToggle: () => void; }

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <motion.aside
      animate={{ width: collapsed ? 68 : 256 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="fixed left-0 top-0 h-full z-50 flex flex-col overflow-hidden shadow-sm"
      style={{
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border)',
      }}
    >
      {/* Brand Header */}
      <div
        className="flex items-center h-[60px] px-4 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md"
          style={{
            background: 'linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-hover) 100%)',
          }}
        >
          <Crown size={19} className="text-white" />
        </div>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="ml-3 overflow-hidden flex-1 min-w-0"
            >
              <p className="text-[16px] font-bold text-slate-900 leading-none tracking-tight">RecruitAI</p>
              <p className="text-[11px] mt-1 font-bold text-sky-700 tracking-wide uppercase">Sky Edition</p>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          onClick={onToggle}
          className="flex-shrink-0 p-1.5 rounded-lg transition-colors ml-auto text-slate-500 hover:text-slate-900 hover:bg-sky-100/60"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href}>
              <div
                className={`sidebar-link ${active ? 'active' : ''}`}
                title={collapsed ? label : undefined}
              >
                <Icon
                  size={18}
                  className={`flex-shrink-0 transition-colors ${active ? 'text-sky-700' : 'text-slate-500'}`}
                />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      className="text-[13.5px] whitespace-nowrap overflow-hidden text-ellipsis font-bold"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User Footer — Fixed Clean Alignment */}
      <div
        className="flex-shrink-0 px-3 py-3"
        style={{ borderTop: '1px solid var(--border)', background: 'rgba(255, 255, 255, 0.4)' }}
      >
        <div className={`flex items-center gap-3 px-2 py-1.5 rounded-xl ${collapsed ? 'justify-center' : ''}`}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-extrabold text-white flex-shrink-0 shadow-sm"
            style={{ background: 'linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-hover) 100%)' }}
          >
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-w-0"
              >
                <p className="text-[13px] font-bold text-slate-900 truncate leading-tight">{user?.name}</p>
                <p className="text-[11px] font-semibold text-sky-800 truncate mt-0.5">
                  {user?.role?.replace(/_/g, ' ')}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          {!collapsed && (
            <button
              onClick={logout}
              className="flex-shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-100 transition-colors"
              title="Sign out"
            >
              <LogOut size={14} />
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
