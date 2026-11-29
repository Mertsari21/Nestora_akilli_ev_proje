import React, { useEffect, useState } from 'react';
import {
  Home,
  Info,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  User,
} from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';

export const ProfileSettingsView: React.FC = () => {
  const {
    userEmail,
    theme,
    toggleTheme,
    unitPrice,
    setUnitPrice,
    householdProfile,
    updateHouseholdProfile,
    resetSimulation,
    logout,
    activeDeviceCount,
    devices,
    ecoMode,
  } = useSmartHome();

  const [budgetDraft, setBudgetDraft] = useState(String(householdProfile.monthlyBudgetTry));
  const [meterDraft, setMeterDraft] = useState(String(householdProfile.meterReadDay));
  const [priceDraft, setPriceDraft] = useState(String(unitPrice));

  useEffect(() => {
    setBudgetDraft(String(householdProfile.monthlyBudgetTry));
  }, [householdProfile.monthlyBudgetTry]);

  useEffect(() => {
    setMeterDraft(String(householdProfile.meterReadDay));
  }, [householdProfile.meterReadDay]);

  useEffect(() => {
    setPriceDraft(String(unitPrice));
  }, [unitPrice]);

  const handleBudgetChange = (raw: string) => {
    setBudgetDraft(raw);
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 15000) {
      updateHouseholdProfile({ monthlyBudgetTry: Math.round(parsed) });
    }
  };

  const handleBudgetBlur = () => {
    const parsed = parseFloat(budgetDraft);
    if (!Number.isFinite(parsed)) {
      setBudgetDraft(String(householdProfile.monthlyBudgetTry));
      return;
    }
    const clamped = Math.max(100, Math.min(15000, Math.round(parsed)));
    updateHouseholdProfile({ monthlyBudgetTry: clamped });
    setBudgetDraft(String(clamped));
  };

  const handleMeterChange = (raw: string) => {
    setMeterDraft(raw);
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 28) {
      updateHouseholdProfile({ meterReadDay: parsed });
    }
  };

  const handleMeterBlur = () => {
    const parsed = parseInt(meterDraft, 10);
    if (!Number.isFinite(parsed)) {
      setMeterDraft(String(householdProfile.meterReadDay));
      return;
    }
    const clamped = Math.max(1, Math.min(28, parsed));
    updateHouseholdProfile({ meterReadDay: clamped });
    setMeterDraft(String(clamped));
  };

  const handlePriceChange = (raw: string) => {
    setPriceDraft(raw);
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 10) {
      setUnitPrice(parsed);
    }
  };

  const handlePriceBlur = () => {
    const parsed = parseFloat(priceDraft);
    if (!Number.isFinite(parsed)) {
      setPriceDraft(String(unitPrice));
      return;
    }
    const clamped = Math.max(0.5, Math.min(10, Number(parsed.toFixed(2))));
    setUnitPrice(clamped);
    setPriceDraft(String(clamped));
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profil ve Ayarlar
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Ev profili, tarife tercihleri, bütçe hedefi ve simülasyon hakkında bilgiler
        </p>
      </div>

      {/* Hesap Bilgisi */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-nestora-teal-dark dark:text-teal-400 flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              {userEmail}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ev Sahibi Hesabı · {activeDeviceCount}/{devices.length} aktif cihaz ·{' '}
              {ecoMode ? 'Tasarruf Modu Açık' : 'Standart Mod'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span>Çıkış Yap</span>
        </button>
      </section>

      {/* Ev Profili ve Bütçe Ayarları */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Home className="w-5 h-5 text-nestora-teal-dark dark:text-teal-400" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Ev ve Sayaç Profili
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="home-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Ev Adı
            </label>
            <input
              id="home-name"
              type="text"
              value={householdProfile.homeName}
              onChange={(e) => updateHouseholdProfile({ homeName: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="home-type"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Konut Tipi
            </label>
            <input
              id="home-type"
              type="text"
              value={householdProfile.homeType}
              onChange={(e) => updateHouseholdProfile({ homeType: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="home-budget"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Aylık Bütçe Hedefi (₺)
            </label>
            <input
              id="home-budget"
              type="number"
              min={100}
              max={15000}
              step={50}
              value={budgetDraft}
              onChange={(e) => handleBudgetChange(e.target.value)}
              onBlur={handleBudgetBlur}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="meter-day"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Sayaç Okuma Günü (Ayın Günü)
            </label>
            <input
              id="meter-day"
              type="number"
              min={1}
              max={28}
              value={meterDraft}
              onChange={(e) => handleMeterChange(e.target.value)}
              onBlur={handleMeterBlur}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
            />
          </div>
        </div>
      </section>

      {/* Görünüm ve Tarife Ayarları */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Görünüm Teması
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Açık ve koyu arayüz teması arasında geçiş yapın
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Baz 1. Kademe Birim Fiyat (₺/kWh)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Kademeli fatura hesaplamasında baz alınan referans birim fiyat
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.1"
              min="0.5"
              max="10"
              value={priceDraft}
              onChange={(e) => handlePriceChange(e.target.value)}
              onBlur={handlePriceBlur}
              aria-label="Varsayılan birim fiyat"
              className="w-24 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm font-semibold text-right text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400">₺/kWh</span>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Simülasyon Verilerini Sıfırla
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tüm cihazları, kuralları ve etki geçmişini başlangıç senaryosuna döndürür
            </p>
          </div>
          <button
            type="button"
            onClick={resetSimulation}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Sıfırla</span>
          </button>
        </div>
      </section>

      {/* Hakkında / Simülasyon Notu */}
      <section className="bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-nestora-teal-dark dark:text-teal-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            Nestora Hakkında
          </h3>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Bu arayüzdeki tüm cihaz durumları, güç tüketimleri, otomasyon kuralları ve fatura tahminleri simülasyon verileriyle çalışmaktadır. Gerçek cihaz entegrasyonu ileride eklenecek. Güncel tarife için EPDK veya dağıtım şirketinizin resmi internet sitesine bakınız.
          </p>
        </div>
      </section>
    </div>
  );
};
