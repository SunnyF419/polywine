import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { GlassWater } from 'lucide-react';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { Home } from './pages/Home';
import { FoodPairing } from './pages/FoodPairing';
import { TastingNotes } from './pages/TastingNotes';
import { BuddyFinder } from './pages/BuddyFinder';
import { Profile } from './pages/Profile';
import { I18nProvider } from './i18n';
import { legalLinks, openLegalLink } from './services/legalLinks';

const SplashScreen: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(onFinish, 2200);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center animate-fade-out">
      <div className="relative">
        <div className="absolute inset-0 bg-wine-500 blur-3xl opacity-20 rounded-full animate-pulse"></div>
        <GlassWater size={80} className="text-wine-500 relative z-10 animate-bounce" />
      </div>
      <h1 className="mt-6 text-3xl font-bold text-white tracking-widest animate-pulse">POLYU WINE</h1>
      <p className="text-slate-500 text-sm mt-2 font-medium tracking-wide">EST. 2025</p>
    </div>
  );
};

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [ageAccepted, setAgeAccepted] = useState(() => localStorage.getItem('polyu_wine_age_disclaimer_accepted') === 'true');

  const acceptAgeDisclaimer = () => {
    localStorage.setItem('polyu_wine_age_disclaimer_accepted', 'true');
    setAgeAccepted(true);
  };

  if (loading) {
    return <SplashScreen onFinish={() => setLoading(false)} />;
  }

  return (
    <I18nProvider>
      <HashRouter>
        <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 max-w-lg mx-auto w-full border-x border-slate-900/50 shadow-2xl shadow-black relative">
          <Header />
          <main className="flex-1 w-full overflow-y-auto no-scrollbar scroll-smooth">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/pairing" element={<FoodPairing />} />
              <Route path="/tasting" element={<TastingNotes />} />
              <Route path="/buddies" element={<BuddyFinder />} />
              <Route path="/profile" element={<Profile />} />
            </Routes>
          </main>
          <Navigation />
          {!ageAccepted && (
            <div className="fixed inset-0 z-[120] bg-black/75 flex items-end justify-center">
              <div className="w-full max-w-lg bg-slate-950 border-t border-wine-900/60 rounded-t-3xl shadow-2xl">
                <div className="p-5 space-y-4">
                  <div>
                    <h2 className="text-xl font-bold text-white">Alcohol & Age Notice</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      This app is for wine journaling and community discussion only. It does not sell alcohol or encourage underage drinking.
                    </p>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-400">
                    <li>Users must comply with local laws and university policies.</li>
                    <li>Alcohol-related content is intended for users of legal drinking age.</li>
                    <li>Unsafe content can be reported or blocked inside the app.</li>
                  </ul>
                  <button
                    onClick={() => openLegalLink(legalLinks.alcoholDisclaimer)}
                    className="text-sm font-semibold text-wine-300 hover:text-wine-200"
                  >
                    Read full disclaimer
                  </button>
                  <div className="grid grid-cols-1 gap-3 pt-2">
                    <button
                      onClick={acceptAgeDisclaimer}
                      className="w-full rounded-xl bg-wine-600 py-3 font-bold text-white"
                    >
                      I understand and am of legal drinking age
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </HashRouter>
    </I18nProvider>
  );
};

export default App;
