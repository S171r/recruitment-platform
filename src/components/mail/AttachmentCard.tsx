'use client';

import { Download, Eye, FileText, Image, File } from 'lucide-react';
import type { NormalizedAttachment } from '@/lib/mail/types';

interface Props {
  attachment: NormalizedAttachment;
  accountId: string;
  messageId: string;
  authToken: string;
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return Image;
  if (mimeType === 'application/pdf') return FileText;
  if (mimeType.includes('word') || mimeType.includes('document')) return FileText;
  if (mimeType.includes('sheet') || mimeType.includes('excel')) return FileText;
  return File;
}

const PREVIEWABLE = ['image/jpeg','image/png','image/gif','image/webp','application/pdf','text/plain'];

export default function AttachmentCard({ attachment, accountId, messageId, authToken }: Props) {
  const downloadUrl = `/api/mail/${accountId}/messages/${messageId}/attachments/${attachment.id}`;
  const Icon = fileIcon(attachment.mimeType);
  const isPreviewable = PREVIEWABLE.includes(attachment.mimeType);

  const handleDownload = async () => {
    const res = await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = attachment.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePreview = async () => {
    const res = await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl border transition-all hover:border-sky-200 hover:bg-sky-50/40"
      style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
    >
      {/* Icon */}
      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'var(--gold-light)', border: '1px solid var(--gold-primary)' }}>
        <Icon size={16} className="text-sky-700" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-[12.5px] font-bold text-slate-800 truncate">{attachment.filename}</p>
        <p className="text-[11px] font-semibold text-slate-400">
          {attachment.mimeType.split('/')[1]?.toUpperCase() || 'FILE'} • {formatBytes(attachment.size)}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {isPreviewable && (
          <button
            onClick={handlePreview}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold text-sky-700 hover:bg-sky-100 transition-colors"
            title="Preview"
          >
            <Eye size={12} />
            <span>Preview</span>
          </button>
        )}
        <button
          onClick={handleDownload}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold text-slate-600 hover:bg-slate-100 transition-colors"
          title="Download"
        >
          <Download size={12} />
          <span>Download</span>
        </button>
      </div>
    </div>
  );
}
