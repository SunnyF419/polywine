import React, { useEffect, useState, useRef } from 'react';
import { Camera, Star, Save, Wand2, Loader2, CalendarDays } from 'lucide-react';
import { tastingApi } from '../services/apiClient';
import { useI18n } from '../i18n';
import { isAiFeaturesEnabled } from '../services/featureFlags';
import { TastingNote } from '../types';

export const TastingNotes: React.FC = () => {
  const { t } = useI18n();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [myNotes, setMyNotes] = useState<TastingNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [notesError, setNotesError] = useState('');
  
  const [form, setForm] = useState({
    wineName: '',
    vintage: '',
    region: '',
    rating: 0,
    notes: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMyNotes = async () => {
    setLoadingNotes(true);
    setNotesError('');
    try {
      const notes = await tastingApi.list();
      setMyNotes(notes);
    } catch (err: any) {
      setNotesError(err.message === 'Authentication required' ? t('signInBeforeSave') : err.message || t('loadNotesFailed'));
    } finally {
      setLoadingNotes(false);
    }
  };

  useEffect(() => {
    loadMyNotes();
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImagePreview(base64);
        if (isAiFeaturesEnabled) {
          analyzeLabel(base64);
        } else {
          setMessage(t('aiScanPausedHint'));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeLabel = async (base64: string) => {
    setAnalyzing(true);
    try {
      const { analyzeWineLabel } = await import('../services/geminiService');
      const data = await analyzeWineLabel(base64);
      if (data) {
        setForm(prev => ({
          ...prev,
          wineName: data.wineName || prev.wineName,
          vintage: data.vintage || prev.vintage,
          region: data.region || prev.region,
          notes: prev.notes || data.description || ''
        }));
      }
    } catch {
      setMessage(t('aiScanFailed'));
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePolishNotes = async () => {
    if (!isAiFeaturesEnabled) {
      setMessage(t('aiPolishPaused'));
      return;
    }
    if (!form.notes) return;
    setPolishing(true);
    try {
      const { polishTastingNote } = await import('../services/geminiService');
      const polished = await polishTastingNote(form.notes, form.wineName);
      if (polished) setForm(prev => ({ ...prev, notes: polished }));
    } catch {
      setMessage(t('aiPolishFailed'));
    } finally {
      setPolishing(false);
    }
  };

  const handleSave = async () => {
    if (!form.wineName || !form.notes) {
      setMessage(t('addWineBeforeSave'));
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      const newNote = await tastingApi.create({
        wineName: form.wineName,
        vintage: form.vintage,
        region: form.region,
        rating: form.rating,
        notes: form.notes,
        imageUrl: imagePreview || undefined
      });
      setMyNotes(prev => [newNote, ...prev.filter(note => note.id !== newNote.id)]);
      setMessage(t('savedJournal'));
      setForm({ wineName: '', vintage: '', region: '', rating: 0, notes: '' });
      setImagePreview(null);
    } catch (err: any) {
      setMessage(err.message === 'Authentication required' ? t('signInBeforeSave') : err.message || t('saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 pb-24">
      <h2 className="text-2xl font-bold text-white mb-6">{t('newTastingNote')}</h2>
      {!isAiFeaturesEnabled && (
        <div className="mb-5 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-4 text-sm text-amber-200">
          <p className="font-semibold text-amber-100">{t('aiFeaturesPausedTitle')}</p>
          <p className="mt-1 text-amber-200/80">{t('manualTastingStillAvailable')}</p>
        </div>
      )}
      
      <div className="space-y-6">
        {/* Image Upload Area */}
        <div 
          onClick={() => fileInputRef.current?.click()}
          className={`relative h-48 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center overflow-hidden transition-colors cursor-pointer
            ${imagePreview ? 'border-wine-900 bg-slate-900' : 'border-slate-700 bg-slate-800/50 hover:bg-slate-800 hover:border-slate-500'}
          `}
        >
          {imagePreview ? (
            <>
                <img src={imagePreview} alt="Label" className="w-full h-full object-cover opacity-50" />
                <div className="absolute inset-0 flex items-center justify-center">
                    {analyzing && (
                         <div className="bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full flex items-center space-x-2 text-white text-sm">
                            <Loader2 className="animate-spin" size={16} />
                            <span>{t('analyzingLabel')}</span>
                         </div>
                    )}
                </div>
            </>
          ) : (
            <div className="text-center text-slate-400">
              <div className="bg-slate-700 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2">
                 <Camera size={24} />
              </div>
              <span className="text-sm font-medium">{isAiFeaturesEnabled ? t('tapScanLabel') : t('tapAddLabelPhoto')}</span>
            </div>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />
        </div>

        {/* Form Fields */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('wineName')}</label>
            <input 
              type="text" 
              value={form.wineName}
              onChange={e => setForm({...form, wineName: e.target.value})}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-wine-500 outline-none"
              placeholder="e.g. Penfolds Bin 389"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('vintage')}</label>
                <input 
                  type="text" 
                  value={form.vintage}
                  onChange={e => setForm({...form, vintage: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-wine-500 outline-none"
                  placeholder="2018"
                />
             </div>
             <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">{t('region')}</label>
                <input 
                  type="text" 
                  value={form.region}
                  onChange={e => setForm({...form, region: e.target.value})}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-wine-500 outline-none"
                  placeholder="Barossa"
                />
             </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">{t('rating')}</label>
            <div className="flex space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button 
                  key={star}
                  type="button"
                  onClick={() => setForm({...form, rating: star})}
                  className={`${star <= form.rating ? 'text-yellow-500' : 'text-slate-700'} transition-colors`}
                >
                  <Star size={32} fill={star <= form.rating ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
                 <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">{t('tastingNotes')}</label>
                 <button 
                    type="button"
                    onClick={handlePolishNotes}
                    disabled={polishing || !form.notes || !isAiFeaturesEnabled}
                    className="text-xs flex items-center space-x-1 text-wine-400 hover:text-wine-300 disabled:opacity-50"
                    title={!isAiFeaturesEnabled ? t('aiPaused') : undefined}
                 >
                    {polishing ? <Loader2 className="animate-spin" size={12} /> : <Wand2 size={12} />}
                    <span>{t('aiPolish')}</span>
                 </button>
            </div>
            <textarea 
              rows={4}
              value={form.notes}
              onChange={e => setForm({...form, notes: e.target.value})}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:ring-1 focus:ring-wine-500 outline-none text-sm leading-relaxed"
              placeholder="Describe the appearance, nose, and palate..."
            />
          </div>
        </div>

        {message && (
          <div className="text-sm text-slate-300 bg-slate-900 border border-slate-800 rounded-xl p-3">
            {message}
          </div>
        )}

        <button onClick={handleSave} disabled={saving} className="w-full bg-white text-slate-900 font-bold py-4 rounded-xl flex items-center justify-center space-x-2 active:scale-95 transition-transform disabled:opacity-60">
            {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
            <span>{saving ? t('saving') : t('saveJournal')}</span>
        </button>
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">{t('myJournal')}</h3>
          {loadingNotes && <Loader2 className="animate-spin text-slate-500" size={18} />}
        </div>

        {notesError && (
          <div className="mb-4 text-sm text-red-200 bg-red-950/40 border border-red-900 rounded-xl p-3">
            {notesError}
          </div>
        )}

        {!loadingNotes && !notesError && myNotes.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm text-slate-400">
            {t('noMyNotes')}
          </div>
        )}

        <div className="space-y-4">
          {myNotes.map(note => (
            <article key={note.id} className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
              {note.imageUrl && (
                <img src={note.imageUrl} alt={note.wineName} className="h-44 w-full object-cover" />
              )}
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-lg font-bold text-white truncate">{note.wineName}</h4>
                    <p className="text-sm text-slate-500 truncate">
                      {[note.vintage, note.region].filter(Boolean).join(' / ') || t('manualJournalEntry')}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center text-yellow-500" aria-label={`${note.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star key={star} size={14} fill={star <= note.rating ? 'currentColor' : 'none'} className={star <= note.rating ? 'text-yellow-500' : 'text-slate-700'} />
                    ))}
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">{note.notes}</p>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays size={14} />
                  <span>{new Date(note.timestamp).toLocaleDateString()}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
