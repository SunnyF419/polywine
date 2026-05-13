import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Wine, Utensils, Users, BookOpen, UserCircle } from 'lucide-react';
import { useI18n } from '../i18n';

export const Navigation: React.FC = () => {
  const location = useLocation();
  const { t } = useI18n();
  
  const navItems = [
    { path: '/', label: t('explore'), icon: Wine },
    { path: '/pairing', label: t('pairing'), icon: Utensils },
    { path: '/tasting', label: t('journal'), icon: BookOpen },
    { path: '/buddies', label: t('buddies'), icon: Users },
    { path: '/profile', label: t('me'), icon: UserCircle },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 pb-safe z-50">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center w-full h-full active:scale-95 transition-all duration-200 ${
                isActive ? 'text-wine-500' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <div className={`relative p-1 rounded-full ${isActive ? 'bg-wine-500/10' : ''}`}>
                 <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
