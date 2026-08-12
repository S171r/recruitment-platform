'use client';

import { useState, useCallback, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface Props {
  onSearch: (query: string) => void;
  placeholder?: string;
}

export default function MailSearch({ onSearch, placeholder = 'Search emails...' }: Props) {
  const [value, setValue] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback((q: string) => {
    setValue(q);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearch(q), 400);
  }, [onSearch]);

  const clear = () => {
    setValue('');
    onSearch('');
  };

  return (
    <div className="relative flex-1 max-w-md">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={e => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 text-[13px] font-semibold rounded-xl border transition-all outline-none"
        style={{
          background: 'var(--bg-elevated)',
          borderColor: value ? 'var(--gold-primary)' : 'var(--border)',
          color: 'var(--text-primary)',
          boxShadow: value ? '0 0 0 3px var(--gold-glow)' : 'none',
        }}
      />
      {value && (
        <button
          onClick={clear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
