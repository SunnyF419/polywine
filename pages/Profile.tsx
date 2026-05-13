import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Lock, GraduationCap, Wine, Camera, LogOut, Award, ChevronRight, Settings, Bell, Shield, X, Check, Trash2, Loader2, FileText, LifeBuoy, Users, AlertTriangle, Pencil } from 'lucide-react';
import { UserProfile, WineType } from '../types';
import { authApi, tastingApi } from '../services/apiClient';
import { useI18n } from '../i18n';
import { legalLinks, openLegalLink } from '../services/legalLinks';
import { isAiFeaturesEnabled } from '../services/featureFlags';

export const Profile: React.FC = () => {
  const { t, lang, setLang } = useI18n();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [noteCount, setNoteCount] = useState(0);
  const [activePanel, setActivePanel] = useState<'settings' | 'notifications' | 'privacy' | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState<Partial<UserProfile>>({});
  const [profileMessage, setProfileMessage] = useState('');
  const [compactCards, setCompactCards] = useState(() => localStorage.getItem('polyu_wine_compact_cards') === 'true');
  const [notificationPrefs, setNotificationPrefs] = useState(() => ({
    buddyRequests: localStorage.getItem('polyu_wine_notify_requests') !== 'false',
    buddyMessages: localStorage.getItem('polyu_wine_notify_messages') !== 'false',
    aiResults: localStorage.getItem('polyu_wine_notify_ai') !== 'false'
  }));
  
  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register State
  const [formData, setFormData] = useState<Partial<UserProfile> & { email: string; password: string; legalDrinkingAgeAccepted: boolean }>({
    email: '',
    password: '',
    legalDrinkingAgeAccepted: false,
    name: '',
    role: 'Student',
    major: '',
    year: 'Year 1',
    favoriteWine: WineType.RED,
    favoriteGrapes: '',
    bio: '',
    avatarUrl: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!localStorage.getItem(authApi.tokenKey)) return;
    authApi.me()
      .then(setCurrentUser)
      .catch(() => authApi.logout());
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    tastingApi.list()
      .then(notes => setNoteCount(notes.length))
      .catch(() => setNoteCount(0));
  }, [currentUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await authApi.login(loginEmail, loginPassword);
      setCurrentUser(user);
    } catch (err: any) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await authApi.register({
        ...formData,
        email: formData.email,
        password: formData.password
      });
      setCurrentUser(user);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    authApi.logout();
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setError('');
    try {
      await authApi.deleteAccount();
      setCurrentUser(null);
      setShowDeleteConfirm(false);
      setNoteCount(0);
    } catch (err: any) {
      setError(err.message || t('deleteAccountFailed'));
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, avatarUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const startEditProfile = () => {
    if (!currentUser) return;
    setProfileDraft({
      name: currentUser.name,
      role: currentUser.role,
      major: currentUser.major || '',
      year: currentUser.year || 'Year 1',
      favoriteWine: currentUser.favoriteWine,
      favoriteGrapes: currentUser.favoriteGrapes || '',
      bio: currentUser.bio || '',
      avatarUrl: currentUser.avatarUrl || '/icons/icon.svg'
    });
    setProfileMessage('');
    setError('');
    setEditingProfile(true);
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileDraft(prev => ({ ...prev, avatarUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileMessage('');
    try {
      const updated = await authApi.updateProfile(profileDraft);
      setCurrentUser(updated);
      setEditingProfile(false);
      setProfileMessage(t('profileUpdated'));
    } catch (err: any) {
      setProfileMessage(err.message || t('profileUpdateFailed'));
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleCompactCards = () => {
    const next = !compactCards;
    setCompactCards(next);
    localStorage.setItem('polyu_wine_compact_cards', String(next));
  };

  const toggleNotification = (key: keyof typeof notificationPrefs) => {
    setNotificationPrefs(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('polyu_wine_notify_requests', String(next.buddyRequests));
      localStorage.setItem('polyu_wine_notify_messages', String(next.buddyMessages));
      localStorage.setItem('polyu_wine_notify_ai', String(next.aiResults));
      return next;
    });
  };

  const ToggleRow: React.FC<{ title: string; subtitle?: string; active: boolean; onClick: () => void }> = ({ title, subtitle, active, onClick }) => (
    <button onClick={onClick} className="w-full flex items-center justify-between rounded-xl bg-slate-900 border border-slate-800 p-4 text-left">
      <div className="min-w-0 pr-4">
        <p className="text-sm font-semibold text-slate-100">{title}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{subtitle}</p>}
      </div>
      <div className={`w-12 h-7 rounded-full p-1 transition-colors ${active ? 'bg-wine-600' : 'bg-slate-700'}`}>
        <div className={`w-5 h-5 rounded-full bg-white transition-transform ${active ? 'translate-x-5' : 'translate-x-0'}`} />
      </div>
    </button>
  );

  const SettingsPanel = () => (
    <div className="space-y-5">
      <div>
        <h4 className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-3">{t('languageSetting')}</h4>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'en' as const, label: t('english') },
            { value: 'zh' as const, label: t('chinese') }
          ].map(option => (
            <button
              key={option.value}
              onClick={() => setLang(option.value)}
              className={`flex items-center justify-center space-x-2 rounded-xl border px-4 py-3 text-sm font-semibold ${lang === option.value ? 'border-wine-500 bg-wine-950/40 text-white' : 'border-slate-800 bg-slate-900 text-slate-400'}`}
            >
              {lang === option.value && <Check size={16} />}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-3">{t('displaySettings')}</h4>
        <ToggleRow title={t('compactCards')} subtitle={t('compactCardsHint')} active={compactCards} onClick={toggleCompactCards} />
      </div>
      <p className="text-xs text-slate-600">{t('savedLocally')}</p>
    </div>
  );

  const NotificationsPanel = () => (
    <div className="space-y-3">
      <ToggleRow title={t('buddyRequests')} active={notificationPrefs.buddyRequests} onClick={() => toggleNotification('buddyRequests')} />
      <ToggleRow title={t('buddyMessages')} active={notificationPrefs.buddyMessages} onClick={() => toggleNotification('buddyMessages')} />
      {isAiFeaturesEnabled && (
        <ToggleRow title={t('aiResults')} active={notificationPrefs.aiResults} onClick={() => toggleNotification('aiResults')} />
      )}
      <p className="text-xs text-slate-600 pt-2">{t('savedLocally')}</p>
    </div>
  );

  const PrivacyPanel = () => (
    <div className="space-y-3">
      {[
        { title: t('privacyPolicy'), subtitle: t('privacyPolicyHint'), icon: Shield, url: legalLinks.privacyPolicy },
        { title: t('termsOfUse'), subtitle: t('termsHint'), icon: FileText, url: legalLinks.terms },
        { title: t('supportContact'), subtitle: t('supportHint'), icon: LifeBuoy, url: legalLinks.support },
        { title: t('communityGuidelines'), subtitle: t('communityGuidelinesHint'), icon: Users, url: legalLinks.communityGuidelines },
        { title: t('alcoholDisclaimer'), subtitle: t('alcoholDisclaimerHint'), icon: AlertTriangle, url: legalLinks.alcoholDisclaimer }
      ].map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.title}
            onClick={() => openLegalLink(item.url)}
            className="w-full rounded-xl bg-slate-900 border border-slate-800 p-4 text-left flex items-center space-x-3 hover:bg-slate-800/60"
          >
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-wine-400">
              <Icon size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-100">{item.title}</p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.subtitle}</p>
            </div>
            <ChevronRight size={16} className="text-slate-600" />
          </button>
        );
      })}
    </div>
  );

  const panelTitle = activePanel === 'settings' ? t('appSettings') : activePanel === 'notifications' ? t('notifications') : t('privacyPolicy');

  // --- RENDER PROFILE VIEW ---
  if (currentUser) {
    return (
      <div className="p-4 pb-28 space-y-6">
        {/* Header Card */}
        <div className="relative bg-gradient-to-br from-wine-900 to-slate-900 rounded-3xl p-6 border border-wine-800/30 shadow-lg text-center overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
             <Wine size={120} />
          </div>
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="relative mb-4">
              <img 
                src={currentUser.avatarUrl} 
                alt="Profile" 
                className="w-24 h-24 rounded-full object-cover border-4 border-slate-950 shadow-xl" 
              />
              <div className="absolute bottom-0 right-0 bg-wine-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-900">
                {currentUser.role === 'Student' ? 'S' : currentUser.role === 'Staff' ? 'P' : 'A'}
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-1">{currentUser.name}</h2>
            <div className="flex items-center space-x-2 text-wine-200 text-sm">
              <GraduationCap size={16} />
              <span>{currentUser.major}</span>
              <span>•</span>
              <span>{currentUser.year}</span>
            </div>
          </div>
        </div>

        <button
          onClick={startEditProfile}
          className="w-full rounded-xl bg-slate-900 border border-slate-800 py-3 font-semibold text-slate-100 hover:bg-slate-800/70 transition-colors flex items-center justify-center space-x-2"
        >
          <Pencil size={18} />
          <span>{t('editProfile')}</span>
        </button>

        {profileMessage && !editingProfile && (
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-300">
            {profileMessage}
          </div>
        )}

        {/* Stats / Info */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
            <div className="flex items-center space-x-2 text-wine-400 mb-2">
              <Wine size={18} />
              <span className="text-xs font-bold uppercase tracking-wider">{t('favorite')}</span>
            </div>
            <p className="text-white font-medium text-lg">{currentUser.favoriteWine}</p>
            <p className="text-xs text-slate-500 mt-1 truncate">{currentUser.favoriteGrapes}</p>
          </div>
          
          <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 shadow-sm">
            <div className="flex items-center space-x-2 text-blue-400 mb-2">
              <Award size={18} />
              <span className="text-xs font-bold uppercase tracking-wider">{t('status')}</span>
            </div>
            <p className="text-white font-medium text-lg">{t('novice')}</p>
            <p className="text-xs text-slate-500 mt-1">{noteCount} {t('notesLogged')}</p>
          </div>
        </div>

        {/* Bio */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <h3 className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">{t('aboutMe')}</h3>
          <p className="text-slate-300 text-sm leading-relaxed italic">"{currentUser.bio}"</p>
        </div>

        {/* Settings List */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
            <button onClick={() => setActivePanel('settings')} className="w-full flex items-center justify-between p-4 border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center space-x-3 text-slate-300">
                    <Settings size={20} />
                    <span className="text-sm font-medium">{t('appSettings')}</span>
                </div>
                <ChevronRight size={16} className="text-slate-600" />
            </button>
            <button onClick={() => setActivePanel('notifications')} className="w-full flex items-center justify-between p-4 border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center space-x-3 text-slate-300">
                    <Bell size={20} />
                    <span className="text-sm font-medium">{t('notifications')}</span>
                </div>
                <ChevronRight size={16} className="text-slate-600" />
            </button>
            <button onClick={() => setActivePanel('privacy')} className="w-full flex items-center justify-between p-4 hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center space-x-3 text-slate-300">
                    <Shield size={20} />
                    <span className="text-sm font-medium">{t('privacyPolicy')}</span>
                </div>
                <ChevronRight size={16} className="text-slate-600" />
            </button>
        </div>

        {/* Actions */}
        <button 
          onClick={handleLogout}
          className="w-full py-4 rounded-xl bg-slate-900 border border-slate-800 text-red-400 font-medium hover:bg-red-950/20 hover:border-red-900 transition-all flex items-center justify-center space-x-2"
        >
          <LogOut size={18} />
          <span>{t('signOut')}</span>
        </button>

        {error && (
          <div className="p-3 bg-red-950/40 border border-red-900 rounded-xl text-sm text-red-200">
            {error}
          </div>
        )}

        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="w-full py-4 rounded-xl bg-red-950/20 border border-red-900/60 text-red-300 font-medium hover:bg-red-950/40 transition-all flex items-center justify-center space-x-2"
        >
          <Trash2 size={18} />
          <span>{t('deleteAccount')}</span>
        </button>

        {editingProfile && (
          <div className="fixed inset-0 z-[92] bg-black/60 flex items-end justify-center">
            <div className="w-full max-w-lg bg-slate-950 border-t border-slate-800 rounded-t-3xl max-h-[90vh] overflow-hidden shadow-2xl">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">{t('editProfile')}</h3>
                <button
                  onClick={() => setEditingProfile(false)}
                  className="p-2 rounded-full bg-slate-900 text-slate-400"
                  disabled={savingProfile}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 overflow-y-auto no-scrollbar max-h-[70vh] space-y-4">
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => profileFileInputRef.current?.click()}
                    className="relative w-24 h-24 rounded-full bg-slate-900 border-2 border-dashed border-slate-700 flex items-center justify-center overflow-hidden"
                  >
                    {profileDraft.avatarUrl ? (
                      <img src={profileDraft.avatarUrl} alt="Profile preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="text-slate-500" />
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-black/60 py-1 text-[10px] font-semibold text-white">
                      {t('changeAvatar')}
                    </div>
                  </button>
                  <input type="file" ref={profileFileInputRef} onChange={handleProfileImageUpload} accept="image/*" className="hidden" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('displayName')}</label>
                  <input
                    value={profileDraft.name || ''}
                    onChange={e => setProfileDraft(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('role')}</label>
                    <select
                      value={profileDraft.role || 'Student'}
                      onChange={e => setProfileDraft(prev => ({ ...prev, role: e.target.value as UserProfile['role'] }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500"
                    >
                      <option value="Student">Student</option>
                      <option value="Staff">Staff</option>
                      <option value="Alumni">Alumni</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('year')}</label>
                    <select
                      value={profileDraft.year || 'Year 1'}
                      onChange={e => setProfileDraft(prev => ({ ...prev, year: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500"
                    >
                      <option value="Year 1">Year 1</option>
                      <option value="Year 2">Year 2</option>
                      <option value="Year 3">Year 3</option>
                      <option value="Year 4">Year 4</option>
                      <option value="Graduated">Graduated</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('major')}</label>
                  <input
                    value={profileDraft.major || ''}
                    onChange={e => setProfileDraft(prev => ({ ...prev, major: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('favoriteWineType')}</label>
                    <select
                      value={profileDraft.favoriteWine || WineType.RED}
                      onChange={e => setProfileDraft(prev => ({ ...prev, favoriteWine: e.target.value as WineType }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500"
                    >
                      {Object.values(WineType).map(type => <option key={type} value={type}>{type}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('favoriteGrapes')}</label>
                    <input
                      value={profileDraft.favoriteGrapes || ''}
                      onChange={e => setProfileDraft(prev => ({ ...prev, favoriteGrapes: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('bioLabel')}</label>
                  <textarea
                    rows={4}
                    value={profileDraft.bio || ''}
                    onChange={e => setProfileDraft(prev => ({ ...prev, bio: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-wine-500 text-sm leading-relaxed"
                  />
                </div>

                {profileMessage && (
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-300">
                    {profileMessage}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-800 grid grid-cols-2 gap-3">
                <button
                  onClick={() => setEditingProfile(false)}
                  disabled={savingProfile}
                  className="rounded-xl bg-slate-900 border border-slate-800 py-3 font-bold text-slate-200 disabled:opacity-60"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={savingProfile}
                  className="rounded-xl bg-white py-3 font-bold text-slate-950 disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center space-x-2"
                >
                  {savingProfile && <Loader2 className="animate-spin" size={18} />}
                  <span>{savingProfile ? t('saving') : t('saveProfile')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activePanel && (
          <div className="fixed inset-0 z-[90] bg-black/60 flex items-end justify-center">
            <div className="w-full max-w-lg bg-slate-950 border-t border-slate-800 rounded-t-3xl max-h-[80vh] overflow-hidden shadow-2xl">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">{panelTitle}</h3>
                <button onClick={() => setActivePanel(null)} className="p-2 rounded-full bg-slate-900 text-slate-400">
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 overflow-y-auto no-scrollbar max-h-[65vh]">
                {activePanel === 'settings' && <SettingsPanel />}
                {activePanel === 'notifications' && <NotificationsPanel />}
                {activePanel === 'privacy' && <PrivacyPanel />}
              </div>
              <div className="p-4 border-t border-slate-800">
                <button onClick={() => setActivePanel(null)} className="w-full rounded-xl bg-white py-3 font-bold text-slate-950">
                  {t('close')}
                </button>
              </div>
            </div>
          </div>
        )}

        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[95] bg-black/60 flex items-end justify-center">
            <div className="w-full max-w-lg bg-slate-950 border-t border-red-900/60 rounded-t-3xl shadow-2xl">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">{t('deleteAccountConfirmTitle')}</h3>
                <button onClick={() => setShowDeleteConfirm(false)} className="p-2 rounded-full bg-slate-900 text-slate-400" disabled={deletingAccount}>
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 space-y-4">
                <p className="text-sm text-slate-300 leading-relaxed">{t('deleteAccountConfirmBody')}</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={deletingAccount}
                    className="rounded-xl bg-slate-900 border border-slate-800 py-3 font-bold text-slate-200 disabled:opacity-60"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={deletingAccount}
                    className="rounded-xl bg-red-600 py-3 font-bold text-white disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center space-x-2"
                  >
                    {deletingAccount && <Loader2 className="animate-spin" size={18} />}
                    <span>{deletingAccount ? t('pleaseWait') : t('deleteAccountConfirmButton')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- RENDER AUTH VIEW ---
  return (
    <div className="p-6 h-full flex flex-col justify-center pb-24 animate-fade-in">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-wine-600 to-wine-400 text-white mb-6 shadow-xl shadow-wine-900/40">
          <User size={40} />
        </div>
        <h1 className="text-3xl font-bold text-white mb-2">
          {isRegistering ? t('join') : t('welcomeBack')}
        </h1>
        <p className="text-slate-400 text-sm">
          {isRegistering ? t('createProfileIntro') : t('signInIntro')}
        </p>
      </div>

      <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-950/40 border border-red-900 rounded-xl text-sm text-red-200">
            {error}
          </div>
        )}
        
        {isRegistering && (
          <div className="animate-fade-in-up space-y-4">
            {/* Selfie Upload */}
            <div className="flex justify-center mb-6">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="relative w-24 h-24 rounded-full bg-slate-800 border-2 border-dashed border-slate-600 flex items-center justify-center cursor-pointer overflow-hidden hover:border-wine-500 transition-colors group"
              >
                {formData.avatarUrl ? (
                   <img src={formData.avatarUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                   <Camera className="text-slate-500 group-hover:text-wine-400 transition-colors" />
                )}
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <input 
                type="email" 
                placeholder="PolyU Email"
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 focus:ring-1 focus:ring-wine-500 transition-all"
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
              <input 
                type="text" 
                placeholder="Full Name"
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 focus:ring-1 focus:ring-wine-500 transition-all"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <select 
                className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 transition-all appearance-none"
                value={formData.role}
                onChange={e => setFormData({...formData, role: e.target.value as any})}
              >
                <option value="Student">Student</option>
                <option value="Staff">Staff</option>
                <option value="Alumni">Alumni</option>
              </select>
              <select 
                className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 transition-all appearance-none"
                value={formData.year}
                onChange={e => setFormData({...formData, year: e.target.value})}
              >
                <option value="Year 1">Year 1</option>
                <option value="Year 2">Year 2</option>
                <option value="Year 3">Year 3</option>
                <option value="Year 4">Year 4</option>
                <option value="Graduated">Graduated</option>
              </select>
            </div>

            <input 
              type="text" 
              placeholder="Major (e.g. Hotel Management)"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 transition-all"
              value={formData.major}
              onChange={e => setFormData({...formData, major: e.target.value})}
            />

            <div className="grid grid-cols-2 gap-4">
                <select 
                className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 transition-all appearance-none"
                value={formData.favoriteWine}
                onChange={e => setFormData({...formData, favoriteWine: e.target.value as WineType})}
              >
                {Object.values(WineType).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <input 
                type="text" 
                placeholder="Fav Grapes"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3.5 text-white outline-none focus:border-wine-500 transition-all"
                value={formData.favoriteGrapes}
                onChange={e => setFormData({...formData, favoriteGrapes: e.target.value})}
              />
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-left">
              <input
                type="checkbox"
                checked={formData.legalDrinkingAgeAccepted}
                onChange={e => setFormData({ ...formData, legalDrinkingAgeAccepted: e.target.checked })}
                required
                className="mt-1 h-4 w-4 accent-wine-600"
              />
              <span className="text-xs leading-relaxed text-slate-400">
                {t('legalDrinkingAgeConfirm')}
                {' '}
                <button
                  type="button"
                  onClick={() => openLegalLink(legalLinks.alcoholDisclaimer)}
                  className="font-semibold text-wine-300"
                >
                  {t('readDisclaimer')}
                </button>
              </span>
            </label>
          </div>
        )}

        {/* Common Fields */}
        {!isRegistering && (
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-wine-500 transition-colors" size={20} />
          <input 
            type="email" 
            placeholder="PolyU Email"
            required
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-12 pr-4 py-3.5 text-white outline-none focus:border-wine-500 focus:ring-1 focus:ring-wine-500 transition-all"
            value={loginEmail}
            onChange={e => setLoginEmail(e.target.value)}
            />
          </div>
        )}

        <div className="relative group">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-wine-500 transition-colors" size={20} />
          <input 
            type="password" 
            placeholder="Password"
            required
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-12 pr-4 py-3.5 text-white outline-none focus:border-wine-500 focus:ring-1 focus:ring-wine-500 transition-all"
            value={isRegistering ? formData.password : loginPassword}
            onChange={e => isRegistering ? setFormData({...formData, password: e.target.value}) : setLoginPassword(e.target.value)}
          />
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-wine-600 hover:bg-wine-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-wine-900/30 active:scale-[0.98] transition-all mt-6"
        >
          {loading ? t('pleaseWait') : isRegistering ? t('createProfile') : t('signIn')}
        </button>

        <div className="text-center mt-6">
          <button 
            type="button"
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-slate-400 text-sm hover:text-white transition-colors py-2"
          >
            {isRegistering ? (
              <span>{t('alreadyAccount')} <span className="text-wine-400 font-bold">{t('signIn')}</span></span>
            ) : (
              <span>{t('newHere')} <span className="text-wine-400 font-bold">{t('createProfile')}</span></span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
