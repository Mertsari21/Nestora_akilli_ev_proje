import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  Info,
  LayoutGrid,
  Leaf,
  LogOut,
  Moon,
  Sun,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { AppTab } from '../types/smartHome';
import { NestoraLogo } from './NestoraLogo';
import { ImpactBanner } from './ImpactBanner';

interface NavItem {
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Ana Panel', mobileLabel: 'Ana Panel', icon: LayoutGrid },
  { id: 'energy', label: 'Enerji & Fatura', mobileLabel: 'Enerji', icon: BarChart3 },
  { id: 'savings', label: 'Tasarruf Önerileri', mobileLabel: 'Tasarruf', icon: Leaf },
  { id: 'profile', label: 'Profil & Ayarlar', mobileLabel: 'Profil', icon: User },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    logout,
    userEmail,
    ecoMode,
    liveTotalKw,
    toasts,
    dismissToast,
  } = useSmartHome();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors">
      {/* Masaüstü Sol Kenar Çubuğu (>1024px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="h-24 px-5 flex items-center gap-3.5 border-b border-slate-100 dark:border-slate-800">
          <NestoraLogo size="lg" />
          <div className="min-w-0">
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap block leading-none">
              Nestora
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1 truncate">
              Akıllı Ev Enerji
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Ana Menü">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nestora-teal ${
                  isActive
                    ? 'bg-nestora-teal/10 dark:bg-teal-950/60 text-nestora-teal-dark dark:text-teal-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Kenar Çubuğu Alt Özet ve İşlemler */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Anlık Yük</span>
              <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                {liveTotalKw.toFixed(2)} kW
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Tasarruf Modu</span>
              <span
                className={`font-medium ${
                  ecoMode
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {ecoMode ? 'Açık' : 'Kapalı'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}</span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Çıkış Yap"
              aria-label="Çıkış Yap"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <p className="px-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {userEmail}
          </p>
        </div>
      </aside>

      {/* Mobil / Tablet Üst Çubuk (<1024px) */}
      <header className="lg:hidden sticky top-0 z-30 h-16 px-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5 shrink-0">
          <NestoraLogo size="sm" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Nestora
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono-num text-slate-600 dark:text-slate-300 mr-2">
            <Zap className="w-3.5 h-3.5 text-nestora-teal dark:text-teal-400" />
            {liveTotalKw.toFixed(2)} kW
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-nestora-amber" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={logout}
            aria-label="Çıkış Yap"
            className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Çıkış Yap</span>
          </button>
        </div>
      </header>

      {/* Ana İçerik Alanı */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10 min-w-0 flex flex-col">
        <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          <ImpactBanner />
          {children}
        </div>
        <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6 border-t border-slate-200/70 dark:border-slate-800/70 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>Nestora · Teknolojiyi görünmez kıl, yaşamı kolaylaştır.</span>
          <span>Simülasyon ortamı · Gerçek donanım entegrasyonu ileride eklenecek.</span>
        </footer>
      </main>

      {/* Mobil / Tablet Alt Sekme Çubuğu (<1024px) */}
      <nav
        aria-label="Alt Menü"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-nestora-teal-dark dark:text-teal-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] leading-tight whitespace-nowrap truncate max-w-full">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bildirim (Toast) Yığını */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 shadow-lg flex items-start gap-3 transition-all"
            >
              {toast.variant === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-nestora-green-dark dark:text-nestora-green shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-nestora-teal-dark dark:text-teal-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Bildirimi kapat"
                className="min-h-[44px] min-w-[44px] -mr-1.5 -my-1.5 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
