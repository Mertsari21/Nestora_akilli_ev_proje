import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Leaf,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { NestoraLogo } from './NestoraLogo';

export const LoginScreen: React.FC = () => {
  const { login, theme, toggleTheme } = useSmartHome();
  const [email, setEmail] = useState('ahmet.yilmaz@nestora.tr');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail) {
      setError('Lütfen e-posta adresinizi girin.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (!trimmedPassword) {
      setError('Lütfen şifrenizi girin.');
      return;
    }

    setError('');
    login(trimmedEmail);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Üst Sade Çubuk */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-20 sm:h-24 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <NestoraLogo size="md" className="sm:w-16 sm:h-16" />
          <div className="min-w-0">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap block leading-none">
              Nestora
            </span>
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block mt-1 truncate">
              Teknolojiyi görünmez kıl, yaşamı kolaylaştır.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-nestora-amber" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
          <span className="hidden sm:inline whitespace-nowrap">
            {theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
          </span>
        </button>
      </header>

      {/* Ana İçerik: Mobilde kaydırmasız doğrudan giriş kartı, Masaüstünde 2 Sütun */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-8 lg:py-12 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Sol Tanıtım Alanı (Yalnızca geniş masaüstü ekranlarda görünür; mobilde kaydırmayı önler) */}
          <div className="hidden lg:flex lg:col-span-7 flex-col justify-center space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-semibold text-nestora-teal-dark dark:text-teal-300">
                Nestora · Teknolojiyi görünmez kıl, yaşamı kolaylaştır.
              </p>
              <h2 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                Evinizdeki enerjiyi tek merkezden yönetin ve tasarruf edin
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                Akıllı cihazlarınızı anlık açıp kapatın, canlı güç tüketimini ve aylık fatura tahmininizi izleyin, tek dokunuşla Tasarruf Modunu devreye alın.
              </p>
            </div>

            {/* Sade Değer Metrikleri */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Zap className="w-4 h-4 text-nestora-teal dark:text-teal-400 shrink-0" />
                  <span>Anlık İzleme</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Saniyede bir güncellenen W, kW ve kWh tüketim verileri
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Leaf className="w-4 h-4 text-nestora-green-dark dark:text-nestora-green shrink-0" />
                  <span>Akıllı Tasarruf</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Boşta cihazları otomatik kapatan tek tık Tasarruf Modu
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-nestora-amber shrink-0" />
                  <span>Fatura Kontrolü</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Birim fiyata göre anlık güncellenen aylık ₺ fatura tahmini
                </p>
              </div>
            </div>
          </div>

          {/* Giriş Kartı (Mobilde ilk ekranda tam ve ortalanmış görünür) */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="w-full max-w-md lg:max-w-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 shadow-sm">
              <div className="space-y-1.5 mb-5 sm:mb-6">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Sisteme Giriş Yapın
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Simülasyon ortamına geçmek için e-posta ve şifre bilgilerinizi onaylayın.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    E-posta Adresi
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="ornek@nestora.tr"
                      className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-nestora-teal/40 focus:border-nestora-teal transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Şifre
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Şifrenizi girin"
                      className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-nestora-teal/40 focus:border-nestora-teal transition-colors"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nestora-teal"
                >
                  <span>Giriş Yap</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
                Simülasyon Modu · Gerçek donanım bağlantısı gerektirmez
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
