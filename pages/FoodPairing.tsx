import React, { useState } from 'react';
import { Utensils, Sparkles, Loader2 } from 'lucide-react';
import { PairingSuggestion } from '../types';
import { useI18n } from '../i18n';
import { isAiFeaturesEnabled } from '../services/featureFlags';

const getFriendlyAiError = (error: unknown, fallback: string) => {
  const message = error instanceof Error ? error.message : '';
  if (message.startsWith('Invalid Firebase config:') || message.startsWith('Missing Firebase config:')) {
    return `${fallback} ${message}`;
  }
  if (message) return `${fallback} ${message}`;
  return fallback;
};

export const FoodPairing: React.FC = () => {
  const { t } = useI18n();
  const [food, setFood] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<PairingSuggestion[]>([]);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAiFeaturesEnabled) {
      setError(t('aiFeaturesPausedDescription'));
      return;
    }
    if (!food.trim()) return;

    setLoading(true);
    setError('');
    setSuggestions([]);

    try {
      const { getWinePairing } = await import('../services/geminiService');
      const results = await getWinePairing(food);
      setSuggestions(results);
    } catch (err) {
      setError(getFriendlyAiError(err, t('pairingFailed')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 h-full flex flex-col pb-24">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">{t('pairingTitle')}</h2>
        <p className="text-slate-400 text-sm">{isAiFeaturesEnabled ? t('pairingIntro') : t('aiFeaturesPausedDescription')}</p>
      </div>

      <form onSubmit={handleSearch} className="relative mb-8">
        {!isAiFeaturesEnabled && (
          <div className="mb-4 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-4 text-sm text-amber-200">
            <p className="font-semibold text-amber-100">{t('aiFeaturesPausedTitle')}</p>
            <p className="mt-1 text-amber-200/80">{t('aiFeaturesPausedDescription')}</p>
          </div>
        )}
        <div className="relative">
          <Utensils className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500" size={20} />
          <input
            type="text"
            value={food}
            onChange={(e) => setFood(e.target.value)}
            placeholder={t('pairingPlaceholder')}
            disabled={!isAiFeaturesEnabled}
            className="w-full bg-slate-900 border border-slate-700 text-white pl-12 pr-4 py-4 rounded-2xl focus:ring-2 focus:ring-wine-600 focus:border-transparent outline-none transition-all placeholder:text-slate-600"
          />
        </div>
        <button 
          type="submit" 
          disabled={loading || !food || !isAiFeaturesEnabled}
          className="mt-4 w-full bg-wine-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center space-x-2 transition-all active:scale-95 shadow-lg shadow-wine-900/30"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />}
          <span>{!isAiFeaturesEnabled ? t('aiPaused') : loading ? t('askingSommelier') : t('getSuggestions')}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 bg-red-900/20 border border-red-800 text-red-300 rounded-xl text-sm mb-4">
          {error}
        </div>
      )}

      <div className="space-y-4 overflow-y-auto no-scrollbar flex-1">
        {suggestions.map((item, index) => (
          <div key={index} className="bg-slate-900 border border-slate-800 rounded-xl p-5 animate-fade-in-up hover:border-wine-900/50 transition-colors">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-xl font-serif text-wine-400">{item.wineType}</h3>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/50 px-2 py-1 rounded">
                {item.confidenceScore}% {t('match')}
              </span>
            </div>
            <p className="text-slate-300 font-medium text-sm mb-3">{item.specificRecommendation}</p>
            <div className="bg-slate-950/50 p-3 rounded-lg">
              <p className="text-slate-400 text-xs italic leading-relaxed">"{item.reasoning}"</p>
            </div>
          </div>
        ))}
        
        {suggestions.length === 0 && !loading && !error && isAiFeaturesEnabled && (
            <div className="text-center text-slate-600 mt-10">
                <p className="text-sm">{t('tryDish')}</p>
            </div>
        )}
      </div>
    </div>
  );
};
