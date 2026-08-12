'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  Inbox, Send, FileText, Trash2, Archive, Star,
  AlertCircle, Tag, RefreshCw, Loader2, ChevronDown, Plus
} from 'lucide-react';
import type { NormalizedFolder } from '@/lib/mail/types';
import { useState } from 'react';

interface Props {
  folders: NormalizedFolder[];
  selectedFolder: string;
  onSelectFolder: (folderId: string) => void;
  isLoading: boolean;
  onRefresh: () => void;
}

const FOLDER_ICONS: Record<string, React.ElementType> = {
  inbox: Inbox, sent: Send, drafts: FileText, trash: Trash2,
  archive: Archive, starred: Star, spam: AlertCircle,
};

const MAIN_FOLDER_ORDER = ['inbox', 'starred', 'sent', 'drafts', 'archive', 'trash', 'spam'];

export default function MailSidebar({ folders, selectedFolder, onSelectFolder, isLoading, onRefresh }: Props) {
  const [labelsOpen, setLabelsOpen] = useState(true);

  const mainFolders = [...folders]
    .filter(f => f.type !== 'custom')
    .sort((a, b) => MAIN_FOLDER_ORDER.indexOf(a.type) - MAIN_FOLDER_ORDER.indexOf(b.type));

  const customFolders = folders.filter(f => f.type === 'custom');

  return (
    <div
      className="w-full flex flex-col h-full border-r overflow-y-auto select-none"
      style={{ background: '#f6f8fc', borderColor: 'var(--border)' }}
    >
      {/* Compose Button */}
      <div className="px-3 pt-4 pb-2">
        <button
          onClick={() => alert('Compose is read-only in this version.')}
          className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white hover:bg-sky-50 text-slate-800 font-extrabold text-[13.5px] shadow-sm border border-slate-200/60 transition-all active:scale-95 cursor-pointer w-36 hover:shadow-md"
        >
          <Plus size={18} className="text-sky-605" />
          <span>Compose</span>
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 mt-2">
        <span className="text-[10.5px] font-black uppercase tracking-widest text-slate-400">Folders</span>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
          title="Refresh"
        >
          {isLoading
            ? <Loader2 size={13} className="animate-spin" />
            : <RefreshCw size={13} />
          }
        </button>
      </div>

      {/* Main Folders */}
      <nav className="flex-1 py-1 pr-3">
        <div className="space-y-0.5">
          {mainFolders.map(folder => (
            <FolderItem
              key={folder.id}
              folder={folder}
              isSelected={selectedFolder === folder.id}
              onSelect={() => onSelectFolder(folder.id)}
            />
          ))}
        </div>

        {/* Custom Labels */}
        {customFolders.length > 0 && (
          <div className="mt-4">
            <button
              onClick={() => setLabelsOpen(o => !o)}
              className="w-full flex items-center gap-2 px-4 py-1.5 text-[10.5px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <Tag size={10} />
              Labels
              <ChevronDown size={10} className={`ml-auto transition-transform ${labelsOpen ? '' : '-rotate-90'}`} />
            </button>
            <AnimatePresence>
              {labelsOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden space-y-0.5"
                >
                  {customFolders.map(folder => (
                    <FolderItem
                      key={folder.id}
                      folder={folder}
                      isSelected={selectedFolder === folder.id}
                      onSelect={() => onSelectFolder(folder.id)}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Skeleton if loading with no folders yet */}
        {isLoading && folders.length === 0 && (
          <div className="space-y-1 mt-1 pl-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-8 rounded-r-full bg-slate-200/80 animate-pulse" style={{ width: `${70 + (i % 3) * 10}%` }} />
            ))}
          </div>
        )}
      </nav>
    </div>
  );
}

function FolderItem({ folder, isSelected, onSelect }: {
  folder: NormalizedFolder;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const Icon = FOLDER_ICONS[folder.type] || Tag;
  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-r-full text-left transition-all group cursor-pointer ${
        isSelected
          ? 'bg-sky-100 text-sky-900 font-extrabold'
          : 'text-slate-700 hover:bg-slate-200/50 hover:text-slate-900 font-bold'
      }`}
    >
      <Icon
        size={16}
        className={`flex-shrink-0 transition-colors ${isSelected ? 'text-sky-700' : 'text-slate-400 group-hover:text-sky-500'}`}
      />
      <span
        className={`flex-1 text-[13px] truncate transition-colors ${
          isSelected ? 'text-sky-900 font-extrabold' : 'text-slate-700 group-hover:text-slate-900 font-semibold'
        }`}
      >
        {folder.displayName}
      </span>
      {(folder.unreadCount || 0) > 0 && (
        <span
          className={`text-[10px] font-black px-2 py-0.5 rounded-full min-w-[20px] text-center ${
            isSelected ? 'bg-sky-200 text-sky-900' : 'bg-slate-200 text-slate-700'
          }`}
        >
          {folder.unreadCount > 99 ? '99+' : folder.unreadCount}
        </span>
      )}
    </button>
  );
}
