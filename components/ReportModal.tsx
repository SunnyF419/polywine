import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { ReportReason } from '../services/apiClient';
import { useI18n } from '../i18n';

type ReportModalProps = {
  open: boolean;
  targetLabel: string;
  onClose: () => void;
  onSubmit: (reason: ReportReason, details: string) => Promise<void>;
};

const reasons: ReportReason[] = [
  'spam',
  'harassment',
  'hate_abuse',
  'sexual_inappropriate',
  'underage_alcohol',
  'other'
];

export const ReportModal: React.FC<ReportModalProps> = ({ open, targetLabel, onClose, onSubmit }) => {
  const { t } = useI18n();
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit(reason, details);
      setDetails('');
      setReason('spam');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] bg-black/60 flex items-end justify-center">
      <div className="w-full max-w-lg bg-slate-950 border-t border-slate-800 rounded-t-3xl shadow-2xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">{t('reportContent')}</h3>
            <p className="text-xs text-slate-500 mt-1 truncate max-w-[260px]">{targetLabel}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-slate-900 text-slate-400">
            <X size={18} />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-500 font-bold mb-2">{t('reportReason')}</label>
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value as ReportReason)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-wine-500"
            >
              {reasons.map((item) => (
                <option key={item} value={item}>{t(`reportReason_${item}`)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-500 font-bold mb-2">{t('reportDetails')}</label>
            <textarea
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-wine-500"
              placeholder={t('reportDetailsPlaceholder')}
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full rounded-xl bg-wine-600 py-3 font-bold text-white disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center space-x-2"
          >
            {submitting && <Loader2 className="animate-spin" size={18} />}
            <span>{submitting ? t('submitting') : t('submitReport')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
