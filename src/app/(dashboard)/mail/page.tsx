'use client';

import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { MailOpen, X, CheckCircle, AlertCircle, Plug, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import MailConnectScreen from '@/components/mail/MailConnectScreen';
import MailSidebar from '@/components/mail/MailSidebar';
import MessageList from '@/components/mail/MessageList';
import MessageDetail from '@/components/mail/MessageDetail';
import MailSearch from '@/components/mail/MailSearch';
import type { NormalizedEmail, NormalizedFolder } from '@/lib/mail/types';

// ─── Helpers ────────────────────────────────────────────────────────────────

async function apiFetch(url: string, token: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...opts?.headers },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Request failed');
  return json.data;
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function MailPage() {
  const { token } = useAuth();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string>('INBOX');
  const [selectedMessage, setSelectedMessage] = useState<NormalizedEmail | null>(null);
  const [openMessageId, setOpenMessageId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pageTokens, setPageTokens] = useState<string[]>([]);
  const [allMessages, setAllMessages] = useState<NormalizedEmail[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [showConnectScreen, setShowConnectScreen] = useState(false);

  // Handle OAuth callback results
  const oauthConnected = searchParams.get('connected');
  const oauthError = searchParams.get('error');

  useEffect(() => {
    if (oauthConnected) {
      setToast({ type: 'success', msg: `${oauthConnected === 'gmail' ? 'Gmail' : 'Outlook'} connected successfully!` });
      setShowConnectScreen(false);
      queryClient.invalidateQueries({ queryKey: ['mail-accounts'] });
      window.history.replaceState({}, '', '/mail');
    }
    if (oauthError) {
      window.history.replaceState({}, '', '/mail');
    }
  }, [oauthConnected, oauthError, queryClient]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  // ── Fetch Accounts ──────────────────────────────────────────────────────
  const { data: accounts = [], isLoading: accountsLoading } = useQuery({
    queryKey: ['mail-accounts'],
    queryFn: () => apiFetch('/api/mail/accounts', token!),
    enabled: !!token,
    staleTime: 30_000,
  });

  // Auto-select first account
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  // ── Fetch Folders ───────────────────────────────────────────────────────
  const { data: folders = [], isLoading: foldersLoading, refetch: refetchFolders } = useQuery<NormalizedFolder[]>({
    queryKey: ['mail-folders', selectedAccountId],
    queryFn: () => apiFetch(`/api/mail/${selectedAccountId}/folders`, token!),
    enabled: !!token && !!selectedAccountId,
    staleTime: 60_000,
  });

  // Auto-select inbox folder
  useEffect(() => {
    if (folders.length > 0 && selectedFolder === 'INBOX') {
      const inbox = folders.find(f => f.type === 'inbox');
      if (inbox) setSelectedFolder(inbox.id);
    }
  }, [folders, selectedFolder]);

  // ── Fetch Messages ──────────────────────────────────────────────────────
  const currentPageToken = pageTokens[pageTokens.length - 1] || undefined;

  const {
    data: messagesData,
    isLoading: messagesLoading,
    isFetching: messagesRefreshing,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ['mail-messages', selectedAccountId, selectedFolder, searchQuery, currentPageToken],
    queryFn: () => {
      const params = new URLSearchParams({
        folder:   selectedFolder,
        pageSize: '25',
        ...(searchQuery    && { search: searchQuery }),
        ...(currentPageToken && { pageToken: currentPageToken }),
      });
      return apiFetch(`/api/mail/${selectedAccountId}/messages?${params}`, token!);
    },
    enabled: !!token && !!selectedAccountId,
    staleTime: 30_000,
  });

  // Accumulate messages for infinite scroll
  useEffect(() => {
    if (!messagesData?.messages) return;
    if (pageTokens.length === 0) {
      setAllMessages(messagesData.messages);
    } else {
      setAllMessages(prev => {
        const ids = new Set(prev.map((m: NormalizedEmail) => m.id));
        const deduped = messagesData.messages.filter((m: NormalizedEmail) => !ids.has(m.id));
        return [...prev, ...deduped];
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messagesData]);

  // Reset pagination and messages when folder/search changes
  const handleFolderChange = useCallback((folderId: string) => {
    setSelectedFolder(folderId);
    setSelectedMessage(null);
    setOpenMessageId(null);
    setPageTokens([]);
    setAllMessages([]);
    setSearchQuery('');
  }, []);

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q);
    setPageTokens([]);
    setAllMessages([]);
  }, []);

  const handleRefresh = useCallback(() => {
    setPageTokens([]);
    setAllMessages([]);
    refetchMessages();
    refetchFolders();
  }, [refetchMessages, refetchFolders]);

  const handleLoadMore = useCallback(() => {
    if (messagesData?.nextPageToken) {
      setPageTokens(prev => [...prev, messagesData.nextPageToken]);
    }
  }, [messagesData?.nextPageToken]);

  // ── Fetch Full Message ──────────────────────────────────────────────────
  const {
    data: fullMessage,
    isLoading: fullMessageLoading,
  } = useQuery<NormalizedEmail>({
    queryKey: ['mail-message', selectedAccountId, openMessageId],
    queryFn: () => apiFetch(`/api/mail/${selectedAccountId}/messages/${openMessageId}`, token!),
    enabled: !!token && !!selectedAccountId && !!openMessageId,
    staleTime: 60_000,
  });

  const handleSelectMessage = useCallback((msg: NormalizedEmail) => {
    setSelectedMessage(msg);
    setOpenMessageId(msg.id);
    // Optimistically mark as read in list
    setAllMessages(prev =>
      prev.map(m => m.id === msg.id ? { ...m, isRead: true } : m)
    );
    // Notify API
    if (!msg.isRead && selectedAccountId) {
      fetch(`/api/mail/${selectedAccountId}/messages/${msg.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'markRead' }),
      }).catch(() => {});
    }
  }, [selectedAccountId, token]);

  // ── Message Actions ─────────────────────────────────────────────────────
  const { mutateAsync: performAction } = useMutation({
    mutationFn: async (action: string) => {
      if (!selectedAccountId || !openMessageId) return;
      await apiFetch(`/api/mail/${selectedAccountId}/messages/${openMessageId}`, token!, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
    },
    onSuccess: (_, action) => {
      const labels: Record<string, string> = {
        markRead: 'Marked as read', markUnread: 'Marked as unread',
        star: 'Starred', unstar: 'Unstarred',
        archive: 'Archived', delete: 'Moved to trash',
      };
      setToast({ type: 'success', msg: labels[action] || 'Done' });
      // Update local list
      setAllMessages(prev => prev.map(m => {
        if (m.id !== openMessageId) return m;
        if (action === 'markRead')   return { ...m, isRead: true };
        if (action === 'markUnread') return { ...m, isRead: false };
        if (action === 'star')       return { ...m, isStarred: true };
        if (action === 'unstar')     return { ...m, isStarred: false };
        return m;
      }));
      if (action === 'archive' || action === 'delete') {
        setAllMessages(prev => prev.filter(m => m.id !== openMessageId));
        setSelectedMessage(null);
        setOpenMessageId(null);
      }
      queryClient.invalidateQueries({ queryKey: ['mail-folders', selectedAccountId] });
    },
    onError: () => setToast({ type: 'error', msg: 'Action failed. Please try again.' }),
  });

  // ── Disconnect ──────────────────────────────────────────────────────────
  const handleDisconnect = async (accountId: string) => {
    await apiFetch(`/api/mail/accounts/${accountId}/disconnect`, token!, { method: 'DELETE' });
    setSelectedAccountId(null);
    setAllMessages([]);
    queryClient.invalidateQueries({ queryKey: ['mail-accounts'] });
    setToast({ type: 'success', msg: 'Account disconnected.' });
  };

  // ── Configuration check ─────────────────────────────────────────────────
  const gmailConfigured  = !!(process.env.NEXT_PUBLIC_GMAIL_CONFIGURED  === 'true');
  const outlookConfigured = !!(process.env.NEXT_PUBLIC_OUTLOOK_CONFIGURED === 'true');
  // Fallback: try connecting anyway (server will return 503 if not configured)
  const gmailReady  = true;
  const outlookReady = true;

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="absolute inset-0 flex flex-col bg-white" style={{ height: 'calc(100vh - 58px)', overflow: 'hidden' }}>
      {/* Page Header */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center">
            <MailOpen size={16} className="text-sky-600" />
          </div>
          <div>
            <h1 className="text-[18px] font-black text-slate-900 tracking-tight">Mail Center</h1>
            <p className="text-[11.5px] font-semibold text-slate-400">
              {selectedAccountId && accounts.length > 0
                ? accounts.find((a: {id: string; emailAddress: string}) => a.id === selectedAccountId)?.emailAddress || 'Connected'
                : 'Connect your email account'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          {selectedAccountId && (
            <MailSearch onSearch={handleSearch} />
          )}

          {/* Account switcher / disconnect */}
          {accounts.length > 0 && (
            <div className="flex items-center gap-2">
              {accounts.map((acc: {id: string; provider: string; emailAddress: string}) => (
                <div key={acc.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-bold"
                  style={{
                    background: acc.id === selectedAccountId ? 'var(--gold-light)' : 'var(--bg-elevated)',
                    borderColor: acc.id === selectedAccountId ? 'var(--gold-primary)' : 'var(--border)',
                    color: acc.id === selectedAccountId ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                  onClick={() => { setSelectedAccountId(acc.id); setAllMessages([]); setPageTokens([]); setShowConnectScreen(false); }}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  {acc.provider === 'gmail' ? '✉️ Gmail' : '📧 Outlook'}
                </div>
              ))}
              <button
                onClick={() => setShowConnectScreen(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                title="Add account"
              >
                <Plus size={14} />
              </button>
              <button
                onClick={() => selectedAccountId && handleDisconnect(selectedAccountId)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Disconnect account"
              >
                <Plug size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border"
            style={{
              background: toast.type === 'success' ? '#F0FDF4' : '#FFF1F2',
              borderColor: toast.type === 'success' ? '#86EFAC' : '#FECDD3',
              color: toast.type === 'success' ? '#166534' : '#9F1239',
            }}
          >
            {toast.type === 'success'
              ? <CheckCircle size={15} />
              : <AlertCircle size={15} />}
            <span className="text-[13px] font-bold">{toast.msg}</span>
            <button onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100"><X size={13} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Body */}
      {accountsLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 animate-pulse" />
            <div className="text-[13px] font-semibold text-slate-400">Loading mail accounts...</div>
          </div>
        </div>
      ) : (accounts.length === 0 || showConnectScreen) ? (
        <MailConnectScreen
          onConnectGmail={() => {}}
          onConnectOutlook={() => {}}
          gmailConfigured={gmailReady}
          outlookConfigured={outlookReady}
          error={oauthError}
          showCancel={accounts.length > 0}
          onCancel={() => setShowConnectScreen(false)}
        />
      ) : (
        <div className="flex flex-1 overflow-hidden flex-row flex-nowrap min-w-0" style={{ minHeight: 0 }}>
          {/* Mail Sidebar Container */}
          <div className="w-[240px] flex-shrink-0 min-w-[240px] h-full">
            <MailSidebar
              folders={folders}
              selectedFolder={selectedFolder}
              onSelectFolder={handleFolderChange}
              isLoading={foldersLoading}
              onRefresh={handleRefresh}
            />
          </div>

          {/* Message List Container */}
          <div className="w-[360px] flex-shrink-0 min-w-[360px] h-full">
            <MessageList
              messages={allMessages}
              selectedId={openMessageId || undefined}
              onSelect={handleSelectMessage}
              isLoading={messagesLoading}
              isRefreshing={messagesRefreshing && !messagesLoading}
              hasMore={!!messagesData?.nextPageToken}
              onLoadMore={handleLoadMore}
              onRefresh={handleRefresh}
              searchQuery={searchQuery}
            />
          </div>

          {/* Message Detail Container */}
          <div className="flex-1 flex overflow-hidden min-w-0 h-full">
            <MessageDetail
              message={fullMessage || selectedMessage}
              isLoading={fullMessageLoading && !!openMessageId}
              onAction={performAction}
              accountId={selectedAccountId!}
              authToken={token!}
            />
          </div>
        </div>
      )}
    </div>
  );
}
