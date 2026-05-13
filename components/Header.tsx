import React from 'react';
import { GlassWater } from 'lucide-react';
import { useI18n } from '../i18n';

export const Header: React.FC<{ title?: string }> = ({ title = "PolyU Wine" }) => {
  const { t, toggleLang } = useI18n();

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/80 backdrop-blur-md border-b border-slate-800 pt-safe transition-all duration-300">
      <div className="flex items-center justify-between px-4 h-14 max-w-lg mx-auto">
        <div className="flex items-center space-x-2 text-wine-500">
          <GlassWater size={24} />
          <span className="font-bold text-lg tracking-tight text-white">{title}</span>
        </div>
        <button
          onClick={toggleLang}
          className="min-w-10 h-8 rounded-full bg-slate-900 border border-slate-700 px-2 text-xs font-bold text-white shadow-sm"
        >
          {t('language')}
        </button>
      </div>
    </header>
  );
};
