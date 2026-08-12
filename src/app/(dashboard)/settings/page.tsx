'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Zap, Mail, Bell, Shield, Database, Code, ExternalLink, CheckCircle2, Copy, User, Server, Cpu, Key, Lock, Check, Sparkles, Sliders, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const TABS = [
  { id: 'General', label: 'General & Profile', icon: User, desc: 'User profile & system info' },
  { id: 'Email Integration', label: 'Email Integration', icon: Mail, desc: 'SMTP & IMAP polling setup' },
  { id: 'n8n Workflow', label: 'n8n Automation', icon: Zap, desc: 'Automated email pipeline' },
  { id: 'Notifications', label: 'Alert Channels', icon: Bell, desc: 'In-app, Slack & Email alerts' },
  { id: 'Security', label: 'Security & Auth', icon: Shield, desc: 'JWT, Bcrypt & RBAC rules' },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('General');
  const [copied, setCopied] = useState('');

  const webhookUrl = `${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/n8n/webhook`;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="space-y-6 max-w-5xl pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-sky-50 border border-sky-200 text-sky-750 flex items-center gap-1.5 shadow-2xs">
              <Sliders size={13} /> Control Panel
            </span>
          </div>
          <h1 className="text-[28px] font-black text-slate-900 tracking-tight font-sans">Platform Settings</h1>
          <p className="text-[13.5px] font-bold text-slate-500 mt-1">
            Configure recruitment workflows, automated email ingestion, n8n webhooks & security policies
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar Navigation */}
        <div className="w-full lg:w-64 flex-shrink-0 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm space-y-1.5">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full text-left px-4 py-3 rounded-xl text-xs transition-all flex items-center justify-between cursor-pointer group ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500 via-sky-600 to-sky-700 text-white font-extrabold shadow-md shadow-sky-500/20'
                    : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 font-bold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500 group-hover:text-sky-600'
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px]">{tab.label}</p>
                  </div>
                </div>
                <ChevronRight
                  size={14}
                  className={`flex-shrink-0 transition-transform ${isActive ? 'text-sky-200 translate-x-0.5' : 'text-slate-400 opacity-0 group-hover:opacity-100'}`}
                />
              </button>
            );
          })}
        </div>

        {/* Main Content Card Area */}
        <div className="flex-1 w-full min-w-0">
          <AnimatePresence mode="wait">
            {activeTab === 'General' && (
              <motion.div
                key="General"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* User Profile Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-650 flex-shrink-0">
                      <User size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 font-sans">Administrator Profile</h2>
                      <p className="text-xs font-bold text-slate-500">Active account details & access privileges</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Full Name', value: user?.name || 'Sagar Gullipilli' },
                      { label: 'Email Address', value: user?.email || 'sagar.gullipilli@envisioned.consulting' },
                      { label: 'System Access Role', value: user?.role?.replace('_', ' ') || 'ADMIN', badge: true },
                      { label: 'Assigned Department', value: user?.department || 'Talent Acquisition' },
                    ].map(field => (
                      <div key={field.label} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">
                          {field.label}
                        </span>
                        {field.badge ? (
                          <span className="inline-block px-3 py-1 rounded-lg text-xs font-black bg-sky-100 border border-sky-300 text-sky-950 shadow-2xs">
                            {field.value}
                          </span>
                        ) : (
                          <span className="text-[14.5px] font-black text-slate-900 truncate block">{field.value}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Platform Infrastructure Specs Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-650 flex-shrink-0">
                      <Server size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 font-sans">Platform Infrastructure Specs</h2>
                      <p className="text-xs font-bold text-slate-500">Core technology stack & backend parameters</p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs font-bold text-slate-700">
                    <div className="py-3 flex justify-between items-center">
                      <span className="text-slate-500 font-bold">Framework Version</span>
                      <span className="px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-900 font-black font-mono">
                        Next.js 16.3.0 (Turbopack)
                      </span>
                    </div>
                    <div className="py-3 flex justify-between items-center">
                      <span className="text-slate-500 font-bold">AI JD Scoring Engine</span>
                      <span className="px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 font-black">
                        Multi-Signal Match Engine v2.0
                      </span>
                    </div>
                    <div className="py-3 flex justify-between items-center">
                      <span className="text-slate-500 font-bold">Database Engine</span>
                      <span className="px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-black font-mono">
                        MongoDB Atlas (Cluster0)
                      </span>
                    </div>
                    <div className="py-3 flex justify-between items-center">
                      <span className="text-slate-500 font-bold">Automated Pipeline</span>
                      <span className="px-3 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-900 font-black">
                        n8n Email Webhook Engine
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'Email Integration' && (
              <motion.div
                key="Email Integration"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-650 flex-shrink-0">
                      <Mail size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 font-sans">Email Integration Credentials</h2>
                      <p className="text-xs font-bold text-slate-500">Configure outbound SMTP & inbound IMAP variables</p>
                    </div>
                  </div>

                  <p className="text-xs font-extrabold text-slate-600">
                    Configure your SMTP & IMAP variables in your root <code className="bg-slate-100 border border-slate-300 text-slate-900 font-mono px-1.5 py-0.5 rounded font-bold">.env.local</code> file for automatic email ingestion and candidate parsing.
                  </p>

                  <div className="space-y-3">
                    {[
                      { key: 'SMTP_HOST', example: 'smtp.gmail.com', desc: 'Outbound SMTP server host for notifications' },
                      { key: 'SMTP_USER', example: 'recruitment@company.com', desc: 'Email address used for sending candidate updates' },
                      { key: 'SMTP_PASS', example: 'xxxx-xxxx-xxxx-xxxx', desc: 'Gmail App Password or SMTP auth token' },
                      { key: 'IMAP_HOST', example: 'imap.gmail.com', desc: 'Inbound IMAP server polled by n8n workflow' },
                      { key: 'IMAP_USER', example: 'careers@company.com', desc: 'Target inbox where candidates send resumes' },
                    ].map(item => (
                      <div key={item.key} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <div className="flex items-center justify-between">
                          <code className="text-xs font-mono font-black text-sky-900">{item.key}</code>
                          <span className="text-xs font-extrabold text-slate-500">Example: {item.example}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-600">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'n8n Workflow' && (
              <motion.div
                key="n8n Workflow"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-650 flex-shrink-0">
                      <Zap size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 font-sans">n8n Automation Webhook</h2>
                      <p className="text-xs font-bold text-slate-500">Connect your n8n workflow for automated resume parsing</p>
                    </div>
                  </div>

                  <p className="text-xs font-extrabold text-slate-600">
                    Connect your n8n workflow to this webhook endpoint to parse candidate applications automatically from incoming emails.
                  </p>

                  {/* Webhook URL Box */}
                  <div>
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block mb-1.5">
                      Platform Webhook Endpoint URL
                    </label>
                    <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md text-white">
                      <code className="text-xs font-mono text-sky-300 flex-1 break-all font-bold">{webhookUrl}</code>
                      <button
                        onClick={() => copyToClipboard(webhookUrl, 'webhook')}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-white flex items-center gap-1.5 transition-all cursor-pointer flex-shrink-0"
                      >
                        {copied === 'webhook' ? (
                          <>
                            <Check size={14} className="text-emerald-400" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy size={14} /> Copy URL
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 7-Step Pipeline */}
                  <div>
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block mb-3">
                      n8n Automated Processing Pipeline Steps
                    </label>
                    <div className="space-y-2">
                      {[
                        { step: 1, name: 'IMAP Trigger', desc: 'Polls incoming emails every 5 minutes' },
                        { step: 2, name: 'Attachment Downloader', desc: 'Extracts resume attachments (PDF/DOCX)' },
                        { step: 3, name: 'Text Extractor', desc: 'Parses text from resume files' },
                        { step: 4, name: 'Deduplication Check', desc: 'Checks MongoDB for matching Name & Email' },
                        { step: 5, name: 'AI Candidate Analysis', desc: 'Evaluates candidate against active Job Postings' },
                        { step: 6, name: 'Platform Database Ingestion', desc: 'Saves candidate & email to MongoDB' },
                        { step: 7, name: 'Recruiter Notification', desc: 'Emits in-app & email notifications' },
                      ].map(s => (
                        <div key={s.step} className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                          <span className="w-7 h-7 rounded-xl bg-sky-100 border border-sky-300 text-sky-950 font-black text-xs flex items-center justify-center flex-shrink-0">
                            {s.step}
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">{s.name}</p>
                            <p className="text-[11.5px] font-bold text-slate-500">{s.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'Notifications' && (
              <motion.div
                key="Notifications"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-650 flex-shrink-0">
                      <Bell size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 font-sans">Alert Channels</h2>
                      <p className="text-xs font-bold text-slate-500">Configure real-time notification dispatch channels</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { name: 'In-App Alerts', desc: 'Real-time notifications in top bar & dashboard', status: 'ACTIVE', color: 'bg-emerald-100 text-emerald-950 border-emerald-300' },
                      { name: 'Email Alerts (SMTP)', desc: 'Instant email notifications to recruiters', status: 'CONFIGURED', color: 'bg-sky-100 text-sky-950 border-sky-300' },
                      { name: 'Slack Integration', desc: 'Post new applications directly to Slack channel', status: 'READY', color: 'bg-purple-100 text-purple-950 border-purple-300' },
                    ].map(ch => (
                      <div key={ch.name} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-black text-slate-900">{ch.name}</h4>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5">{ch.desc}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[11px] font-black border ${ch.color}`}>
                          {ch.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'Security' && (
              <motion.div
                key="Security"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 flex-shrink-0">
                      <Shield size={20} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 font-sans">Security & Access Control</h2>
                      <p className="text-xs font-bold text-slate-500">Authentication policies & data protection</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { name: 'JWT Authentication', desc: 'Secure token authentication with 7-day expiration', status: 'ACTIVE' },
                      { name: 'Bcrypt Password Hashing', desc: '12-round salted hash encryption', status: 'ENFORCED' },
                      { name: 'Role-Based Access Control (RBAC)', desc: '6 role levels (Admin, HR Manager, Recruiter, etc.)', status: 'ACTIVE' },
                      { name: 'Deduplication Safeguards', desc: 'Matching Name & Email validation before ingestion', status: 'ACTIVE' },
                    ].map(item => (
                      <div key={item.name} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-black text-slate-900">{item.name}</h4>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5">{item.desc}</p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-[11px] font-black bg-emerald-100 border border-emerald-300 text-emerald-950">
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
