import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Camera, ArrowRight, Flag } from 'lucide-react';
import { authApi, communityApi, ReportReason, safetyApi } from '../services/apiClient';
import { TastingNote, UserProfile } from '../types';
import { useI18n } from '../i18n';
import { isAiFeaturesEnabled } from '../services/featureFlags';
import { ReportModal } from '../components/ReportModal';

export const Home: React.FC = () => {
  const { t, lang } = useI18n();
  const [feed, setFeed] = useState<TastingNote[]>([]);
  const [status, setStatus] = useState('');
  const [reportTarget, setReportTarget] = useState<TastingNote | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    communityApi.feed().then(setFeed).catch(() => setFeed([]));
  }, []);

  useEffect(() => {
    if (!localStorage.getItem(authApi.tokenKey)) {
      setCurrentUser(null);
      return;
    }
    authApi.me()
      .then(setCurrentUser)
      .catch(() => {
        authApi.logout();
        setCurrentUser(null);
      });
  }, []);

  const profileName = currentUser?.name?.trim()
    || currentUser?.email?.split('@')[0]?.trim()
    || '';
  const greeting = profileName
    ? `${t('goodEvening')}${lang === 'zh' ? '，' : ', '}${profileName}`
    : t('goodEvening');

  const submitReport = async (reason: ReportReason, details: string) => {
    if (!reportTarget) return;
    try {
      await safetyApi.report('tasting_note', reportTarget.id, reason, details);
      setStatus(t('reportSubmitted'));
    } catch (error: any) {
      setStatus(error.message === 'Authentication required' ? t('signInToConnect') : t('reportFailed'));
    }
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-wine-900 to-slate-900 p-6 border border-wine-800/30 shadow-lg shadow-wine-900/20">
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-white mb-2">{greeting}</h1>
          <p className="text-wine-200 text-sm mb-6">{t('discoverBottle')}</p>
          
          <Link to="/pairing" className="inline-flex items-center space-x-2 bg-white text-wine-900 px-4 py-2 rounded-full font-semibold text-sm hover:bg-wine-50 transition-colors">
            <span>{t('findFoodMatch')}</span>
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-4 translate-y-4">
           <svg width="120" height="120" viewBox="0 0 24 24" fill="currentColor"><path d="M9.375 3a.375.375 0 0 0-.375.375v6.75c0 2.176 1.365 4.027 3.25 4.844V19.5h-2.25a.75.75 0 0 0 0 1.5h7.5a.75.75 0 0 0 0-1.5h-2.25v-4.531c1.885-.817 3.25-2.668 3.25-4.844V3.375A.375.375 0 0 0 18.375 3h-9ZM6 3.375C6 1.51 7.51 0 9.375 0h9C20.24 0 21.75 1.51 21.75 3.375v6.75c0 3.62-2.636 6.64-6.125 7.297V19.5h.625a2.25 2.25 0 0 1 2.25 2.25v.75a1.5 1.5 0 0 1-1.5 1.5H10.5a1.5 1.5 0 0 1-1.5-1.5v-.75a2.25 2.25 0 0 1 2.25-2.25h.625v-2.078C8.386 16.765 5.75 13.745 5.75 10.125v-6.75Z"/></svg>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Link to="/tasting" className="group bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-wine-600 transition-all">
          <div className="bg-slate-800 w-10 h-10 rounded-full flex items-center justify-center mb-3 text-wine-400 group-hover:text-wine-300 group-hover:scale-110 transition-transform">
            <Camera size={20} />
          </div>
          <h3 className="font-semibold text-slate-200">{isAiFeaturesEnabled ? t('scanLabel') : t('addLabelPhoto')}</h3>
          <p className="text-xs text-slate-500 mt-1">{isAiFeaturesEnabled ? t('identifyWine') : t('manualJournalEntry')}</p>
        </Link>
        <Link to="/buddies" className="group bg-slate-900 p-4 rounded-xl border border-slate-800 hover:border-wine-600 transition-all">
          <div className="bg-slate-800 w-10 h-10 rounded-full flex items-center justify-center mb-3 text-blue-400 group-hover:text-blue-300 group-hover:scale-110 transition-transform">
            <Search size={20} />
          </div>
          <h3 className="font-semibold text-slate-200">{t('findBuddies')}</h3>
          <p className="text-xs text-slate-500 mt-1">{t('connectCampus')}</p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-lg font-bold text-slate-200 mb-4">{t('communitySips')}</h2>
        {status && (
          <div className="text-sm text-slate-300 bg-slate-900 border border-slate-800 rounded-xl p-3 mb-3">
            {status}
          </div>
        )}
        <div className="space-y-3">
          {feed.slice(0, 3).map((item) => (
            <div key={item.id} className="flex items-center space-x-3 bg-slate-900/50 p-3 rounded-lg border border-slate-800">
              <img src={item.author?.avatarUrl || '/icons/icon.svg'} alt="Avatar" className="w-10 h-10 rounded-full object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-200 truncate">{item.author?.name || t('member')} {t('tasted')} <span className="text-wine-400">{item.wineName}</span></p>
                <p className="text-xs text-slate-500 truncate">"{item.notes}"</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="text-xs text-slate-600">{Math.max(1, Math.round((Date.now() - item.timestamp) / 3600000))}h ago</span>
                <button
                  onClick={() => setReportTarget(item)}
                  className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-300"
                >
                  <Flag size={12} />
                  <span>{t('report')}</span>
                </button>
              </div>
            </div>
          ))}
          {feed.length === 0 && (
            <div className="text-sm text-slate-500 bg-slate-900/50 p-4 rounded-lg border border-slate-800">
              {t('noCommunityNotes')}
            </div>
          )}
        </div>
      </div>
      <ReportModal
        open={Boolean(reportTarget)}
        targetLabel={reportTarget ? `${reportTarget.author?.name || t('member')} - ${reportTarget.wineName}` : ''}
        onClose={() => setReportTarget(null)}
        onSubmit={submitReport}
      />
    </div>
  );
};
