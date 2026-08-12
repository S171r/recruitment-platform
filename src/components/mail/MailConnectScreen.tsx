'use client';

import { motion } from 'framer-motion';
import { Mail, Globe2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  onConnectGmail: () => void;
  onConnectOutlook: () => void;
  gmailConfigured: boolean;
  outlookConfigured: boolean;
  error?: string | null;
  showCancel?: boolean;
  onCancel?: () => void;
}

export default function MailConnectScreen({
  onConnectGmail,
  onConnectOutlook,
  gmailConfigured,
  outlookConfigured,
  error,
  showCancel = false,
  onCancel,
}: Props) {
  const { token } = useAuth();

  // The connect buttons redirect to our API routes which handle OAuth
  const handleGmail = () => {
    if (!gmailConfigured) return;
    // Pass token via sessionStorage so the callback can use it
    sessionStorage.setItem('mail_connect_token', token || '');
    window.location.href = `/api/mail/accounts/gmail/connect`;
  };

  const handleOutlook = () => {
    if (!outlookConfigured) return;
    sessionStorage.setItem('mail_connect_token', token || '');
    window.location.href = `/api/mail/accounts/outlook/connect`;
  };

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        {/* Header */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center mx-auto mb-5 shadow-sm">
            <Mail size={28} className="text-sky-600" />
          </div>
          <h1 className="text-[26px] font-black text-slate-900 tracking-tight">Mail Center</h1>
          <p className="text-[14px] font-semibold text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
            Connect your Gmail or Outlook account to view emails directly in this application.
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-[13px] font-semibold text-rose-700">
            ⚠️ {decodeErrorMessage(error)}
          </div>
        )}

        {/* Provider Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Gmail */}
          <motion.button
            whileHover={gmailConfigured ? { scale: 1.02 } : {}}
            whileTap={gmailConfigured ? { scale: 0.98 } : {}}
            onClick={handleGmail}
            disabled={!gmailConfigured}
            className="group relative flex flex-col items-center gap-4 p-7 rounded-2xl border-2 transition-all text-left"
            style={{
              background: gmailConfigured ? 'white' : '#F8FAFC',
              borderColor: gmailConfigured ? '#E0F2FE' : '#E2E8F0',
              cursor: gmailConfigured ? 'pointer' : 'not-allowed',
              boxShadow: '0 2px 12px rgba(14,165,233,0.06)',
            }}
          >
            {/* Google G icon */}
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #4285F4 0%, #34A853 50%, #FBBC05 75%, #EA4335 100%)' }}>
              <Globe2 size={24} className="text-white" />
            </div>
            <div className="text-center">
              <p className="text-[15px] font-bold text-slate-900">Gmail</p>
              <p className="text-[12px] font-semibold text-slate-500 mt-1">
                {gmailConfigured ? 'Connect via Google OAuth' : 'Not configured'}
              </p>
            </div>
            {gmailConfigured && (
              <span className="w-full py-2.5 rounded-xl text-center text-[13px] font-extrabold text-white transition-all"
                style={{ background: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)' }}>
                Connect Gmail
              </span>
            )}
            {!gmailConfigured && (
              <span className="text-[11px] font-bold text-slate-400 text-center">
                Set GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET
              </span>
            )}
          </motion.button>

          {/* Outlook */}
          <motion.button
            whileHover={outlookConfigured ? { scale: 1.02 } : {}}
            whileTap={outlookConfigured ? { scale: 0.98 } : {}}
            onClick={handleOutlook}
            disabled={!outlookConfigured}
            className="group relative flex flex-col items-center gap-4 p-7 rounded-2xl border-2 transition-all text-left"
            style={{
              background: outlookConfigured ? 'white' : '#F8FAFC',
              borderColor: outlookConfigured ? '#E0F2FE' : '#E2E8F0',
              cursor: outlookConfigured ? 'pointer' : 'not-allowed',
              boxShadow: '0 2px 12px rgba(14,165,233,0.06)',
            }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
              style={{ background: 'linear-gradient(135deg, #0078D4 0%, #00BCF2 100%)' }}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
                <path d="M7 4H17C17.5523 4 18 4.44772 18 5V19C18 19.5523 17.5523 20 17 20H7C6.44772 20 6 19.5523 6 19V5C6 4.44772 6.44772 4 7 4ZM12 6C9.79086 6 8 7.79086 8 10C8 12.2091 9.79086 14 12 14C14.2091 14 16 12.2091 16 10C16 7.79086 14.2091 6 12 6ZM12 8C13.1046 8 14 8.89543 14 10C14 11.1046 13.1046 12 12 12C10.8954 12 10 11.1046 10 10C10 8.89543 10.8954 8 12 8Z"/>
              </svg>
            </div>
            <div className="text-center">
              <p className="text-[15px] font-bold text-slate-900">Outlook</p>
              <p className="text-[12px] font-semibold text-slate-500 mt-1">
                {outlookConfigured ? 'Connect via Microsoft OAuth' : 'Not configured'}
              </p>
            </div>
            {outlookConfigured && (
              <span className="w-full py-2.5 rounded-xl text-center text-[13px] font-extrabold text-white transition-all"
                style={{ background: 'linear-gradient(135deg, #0078D4 0%, #00BCF2 100%)' }}>
                Connect Outlook
              </span>
            )}
            {!outlookConfigured && (
              <span className="text-[11px] font-bold text-slate-400 text-center">
                Set MICROSOFT_CLIENT_ID & MICROSOFT_CLIENT_SECRET
              </span>
            )}
          </motion.button>
        </div>

        <p className="text-center text-[11.5px] font-semibold text-slate-400 mt-6">
          🔒 Secure OAuth 2.0 — Your password is never shared with this application
        </p>

        {showCancel && onCancel && (
          <div className="flex justify-center mt-6">
            <button
              onClick={onCancel}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-[13px] font-bold text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            >
              Cancel & Back to Inbox
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

function decodeErrorMessage(error: string): string {
  const map: Record<string, string> = {
    auth_failed: 'Authentication failed. Please try again.',
    no_code: 'OAuth authorization was cancelled.',
    gmail_exchange_failed: 'Failed to connect Gmail. Please try again.',
    outlook_exchange_failed: 'Failed to connect Outlook. Please try again.',
    access_denied: 'Access was denied. Please grant the requested permissions.',
  };
  return map[error] || `Connection failed: ${error}`;
}
