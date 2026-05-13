import React, { useEffect, useState } from 'react';
import { Ban, Check, Flag, Loader2, MessageCircle, Send, UserCheck, UserPlus, X } from 'lucide-react';
import { communityApi, ReportReason, safetyApi } from '../services/apiClient';
import { BuddyMessage, BuddyProfile } from '../types';
import { useI18n } from '../i18n';
import { ReportModal } from '../components/ReportModal';

export const BuddyFinder: React.FC = () => {
  const { t } = useI18n();
  const [users, setUsers] = useState<BuddyProfile[]>([]);
  const [selected, setSelected] = useState<BuddyProfile | null>(null);
  const [messages, setMessages] = useState<BuddyMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busyId, setBusyId] = useState('');
  const [status, setStatus] = useState('');
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'user' | 'message';
    targetId: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    communityApi.buddies().then(setUsers).catch(() => setUsers([]));
  }, []);

  const handleConnect = async (user: BuddyProfile) => {
    setBusyId(user.id);
    setStatus('');
    try {
      const connectionStatus = await communityApi.connect(user.id);
      setUsers(prev => prev.map(item => item.id === user.id ? { ...item, connectionStatus } : item));
      setSelected(prev => prev?.id === user.id ? { ...prev, connectionStatus } : prev);
    } catch (err: any) {
      setStatus(err.message === 'Authentication required' ? t('signInToConnect') : err.message || 'Could not connect.');
    } finally {
      setBusyId('');
    }
  };

  const openMessages = async (user: BuddyProfile) => {
    setSelected(user);
    setStatus('');
    try {
      const thread = await communityApi.messages(user.id);
      setMessages(thread);
    } catch (err: any) {
      setMessages([]);
      setStatus(err.message === 'Authentication required' ? t('signInToConnect') : err.message || 'Could not load messages.');
    }
  };

  const sendMessage = async () => {
    if (!selected || !draft.trim()) return;
    const body = draft.trim();
    setDraft('');
    try {
      const message = await communityApi.sendMessage(selected.id, body);
      setMessages(prev => [...prev, message]);
    } catch (err: any) {
      setStatus(err.message === 'Authentication required' ? t('signInToConnect') : err.message || 'Could not send message.');
    }
  };

  const handleReport = async (reason: ReportReason, details: string) => {
    if (!reportTarget) return;
    try {
      await safetyApi.report(reportTarget.targetType, reportTarget.targetId, reason, details);
      setStatus(t('reportSubmitted'));
    } catch (err: any) {
      setStatus(err.message === 'Authentication required' ? t('signInToConnect') : err.message || t('reportFailed'));
    }
  };

  const handleBlock = async (user: BuddyProfile) => {
    if (!window.confirm(t('blockConfirm'))) return;
    setBusyId(user.id);
    setStatus('');
    try {
      await communityApi.blockUser(user.id);
      setUsers(prev => prev.filter(item => item.id !== user.id));
      setSelected(prev => prev?.id === user.id ? null : prev);
      setMessages([]);
      setStatus(t('userBlocked'));
    } catch (err: any) {
      setStatus(err.message === 'Authentication required' ? t('signInToConnect') : err.message || t('blockFailed'));
    } finally {
      setBusyId('');
    }
  };

  const connectionLabel = (user: BuddyProfile) => {
    if (user.connectionStatus === 'connected') return t('connected');
    if (user.connectionStatus === 'pending_received') return t('accept');
    if (user.connectionStatus === 'pending_sent') return t('pending');
    return t('connect');
  };

  const ConnectionIcon = ({ user }: { user: BuddyProfile }) => {
    if (busyId === user.id) return <Loader2 className="animate-spin" size={18} />;
    if (user.connectionStatus === 'connected') return <UserCheck size={18} />;
    if (user.connectionStatus === 'pending_received') return <Check size={18} />;
    return <UserPlus size={18} />;
  };

  return (
    <div className="p-4 pb-24">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">{t('buddiesTitle')}</h2>
        <div className="text-xs bg-slate-800 px-3 py-1 rounded-full text-slate-300">
           {t('polyuNetwork')}
        </div>
      </div>

      {status && (
        <div className="mb-4 p-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-300">
          {status}
        </div>
      )}

      <div className="space-y-4">
        {users.map((user) => (
          <div key={user.id} onClick={() => openMessages(user)} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-start space-x-4 hover:border-slate-700 transition-colors cursor-pointer">
            <img src={user.avatarUrl} alt={user.name} className="w-16 h-16 rounded-full object-cover border-2 border-slate-800" />
            
            <div className="flex-1">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-white">{user.name}</h3>
                  <p className="text-xs text-wine-400 font-medium uppercase">{user.role} • {user.major}</p>
                </div>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    handleConnect(user);
                  }}
                  disabled={busyId === user.id || user.connectionStatus === 'pending_sent'}
                  className="bg-slate-800 p-2 rounded-full text-slate-300 hover:bg-slate-700 hover:text-white transition-colors disabled:opacity-60"
                  title={connectionLabel(user)}
                >
                   <ConnectionIcon user={user} />
                </button>
              </div>
              
              <p className="text-sm text-slate-400 mt-2 line-clamp-2">{user.bio}</p>
              
              <div className="mt-3 flex items-center space-x-2">
                <span className="text-[10px] px-2 py-1 rounded bg-wine-900/30 text-wine-300 border border-wine-900/50">
                  {t('loves')} {user.favoriteWine}
                </span>
                <span className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {connectionLabel(user)}
                </span>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    openMessages(user);
                  }}
                  className="text-xs flex items-center space-x-1 text-slate-500 hover:text-slate-300 ml-auto"
                >
                    <MessageCircle size={14} />
                    <span>{t('message')}</span>
                </button>
              </div>
              <div className="mt-3 flex items-center space-x-3">
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    setReportTarget({ targetType: 'user', targetId: user.id, label: user.name });
                  }}
                  className="text-xs inline-flex items-center space-x-1 text-slate-500 hover:text-red-300"
                >
                  <Flag size={14} />
                  <span>{t('report')}</span>
                </button>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    handleBlock(user);
                  }}
                  disabled={busyId === user.id}
                  className="text-xs inline-flex items-center space-x-1 text-slate-500 hover:text-red-300 disabled:opacity-50"
                >
                  <Ban size={14} />
                  <span>{t('block')}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-[80] bg-black/60 flex items-end justify-center">
          <div className="w-full max-w-lg bg-slate-950 border-t border-slate-800 rounded-t-3xl max-h-[78vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center space-x-3">
              <img src={selected.avatarUrl} alt={selected.name} className="w-12 h-12 rounded-full object-cover" />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-white truncate">{selected.name}</h3>
                <p className="text-xs text-slate-500 truncate">{selected.role} • {selected.major} • {t('loves')} {selected.favoriteWine}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 rounded-full bg-slate-900 text-slate-400">
                <X size={18} />
              </button>
            </div>

            <div className="p-4 bg-slate-900/40 border-b border-slate-800">
              <p className="text-sm text-slate-300 leading-relaxed">{selected.bio}</p>
              <button
                onClick={() => handleConnect(selected)}
                disabled={busyId === selected.id || selected.connectionStatus === 'pending_sent'}
                className="mt-3 inline-flex items-center space-x-2 rounded-full bg-wine-600 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-800 disabled:text-slate-500"
              >
                <ConnectionIcon user={selected} />
                <span>{connectionLabel(selected)}</span>
              </button>
              <div className="mt-3 flex items-center space-x-3">
                <button
                  onClick={() => setReportTarget({ targetType: 'user', targetId: selected.id, label: selected.name })}
                  className="text-xs inline-flex items-center space-x-1 text-slate-500 hover:text-red-300"
                >
                  <Flag size={14} />
                  <span>{t('report')}</span>
                </button>
                <button
                  onClick={() => handleBlock(selected)}
                  disabled={busyId === selected.id}
                  className="text-xs inline-flex items-center space-x-1 text-slate-500 hover:text-red-300 disabled:opacity-50"
                >
                  <Ban size={14} />
                  <span>{t('block')}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3">
              {messages.length === 0 && (
                <p className="text-sm text-slate-600 text-center py-8">{t('noMessages')}</p>
              )}
              {messages.map((message) => {
                const mine = message.senderId !== selected.id;
                return (
                  <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[78%] ${mine ? 'text-right' : 'text-left'}`}>
                      <div className={`rounded-2xl px-4 py-2 text-sm ${mine ? 'bg-wine-600 text-white' : 'bg-slate-900 text-slate-200 border border-slate-800'}`}>
                        {message.body}
                      </div>
                      {!mine && (
                        <button
                          onClick={() => setReportTarget({ targetType: 'message', targetId: message.id, label: `${selected.name}: ${message.body.slice(0, 48)}` })}
                          className="mt-1 text-[10px] inline-flex items-center gap-1 text-slate-600 hover:text-red-300"
                        >
                          <Flag size={11} />
                          <span>{t('report')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-800 flex items-center space-x-2">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') sendMessage();
                }}
                placeholder={t('messagePlaceholder')}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-full px-4 py-3 text-white outline-none focus:border-wine-500"
              />
              <button onClick={sendMessage} disabled={!draft.trim()} className="w-11 h-11 rounded-full bg-wine-600 text-white flex items-center justify-center disabled:bg-slate-800 disabled:text-slate-500">
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
      <ReportModal
        open={Boolean(reportTarget)}
        targetLabel={reportTarget?.label || ''}
        onClose={() => setReportTarget(null)}
        onSubmit={handleReport}
      />
    </div>
  );
};
