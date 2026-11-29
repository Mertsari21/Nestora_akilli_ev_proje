import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Leaf,
  LogOut,
  Sparkles,
  Trees,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { calculateCarbonFootprint, formatTurkishNumber } from '../utils/energyCalculations';
import { AnimatedNumber } from './AnimatedNumber';
import { ImpactHistoryPanel } from './ImpactHistoryPanel';

export const SavingsView: React.FC = () => {
  const {
    devices,
    ecoMode,
    ecoSummary,
    toggleEcoMode,
    recommendations,
    applyRecommendation,
    applyAllRecommendations,
    estimatedMonthlyBill,
    estimatedMonthlyKwh,
    liveTotalKw,
    setActiveTab,
    logout,
  } = useSmartHome();

  const pendingRecs = recommendations.filter((r) => !r.isApplied);
  const totalPotentialTry = pendingRecs.reduce(
    (sum, r) => sum + r.estimatedMonthlySavingsTry,
    0
  );
  const totalPotentialKwh = pendingRecs.reduce(
    (sum, r) => sum + r.estimatedMonthlyKwh,
    0
  );

  // Merkezi karbon ayak izi hesabı (0 kWh için 0 ağaç)
  const { monthlyCo2Kg, annualCo2Kg, treesEquivalent } =
    calculateCarbonFootprint(estimatedMonthlyKwh);

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Tasarruf Önerileri
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Anlık kullanım verilerinize göre oluşturulan akıllı enerji tasarrufu ve karbon azaltım aksiyonları
        </p>
      </div>

      {/* Büyük Tasarruf Modu Ana Kontrol Paneli */}
      <section
        className={`rounded-2xl border p-5 sm:p-7 transition-colors ${
          ecoMode
            ? 'bg-green-50/80 dark:bg-green-950/30 border-nestora-green dark:border-green-800'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-nestora-green-dark dark:text-nestora-green">
              <Leaf className="w-5 h-5" />
              <span>Akıllı Tasarruf Modu</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {ecoMode
                ? 'Tasarruf Modu şu an aktif — Gereksiz tüketim kesildi'
                : 'Tek dokunuşla boşta cihazları kapatın ve faturayı düşürün'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Tasarruf Modu açıldığında boşta kalan dizüstü bilgisayar, kullanılmayan koridor/mutfak ışıkları ve boş oda TV otomatik kapatılır; klima 24°C optimum çalışma değerine getirilir.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-mono-num text-slate-700 dark:text-slate-300">
              <span>
                Anlık Yük: <AnimatedNumber value={liveTotalKw} decimals={2} /> kW
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Tahmini Aylık Fatura:{' '}
                <AnimatedNumber value={estimatedMonthlyBill} decimals={0} /> ₺
              </span>
              {!ecoMode && totalPotentialTry > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-nestora-green-dark dark:text-nestora-green font-semibold">
                    Açık Fırsat: ~{formatTurkishNumber(totalPotentialTry, 0)} ₺/ay
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={ecoMode}
              onClick={toggleEcoMode}
              className={`min-h-[52px] px-6 py-3 rounded-xl font-semibold text-sm flex items-center gap-3 transition-all cursor-pointer shadow-sm ${
                ecoMode
                  ? 'bg-nestora-green-dark hover:bg-green-900 text-white'
                  : 'bg-nestora-teal hover:bg-nestora-teal-dark text-white'
              }`}
            >
              <span
                className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                  ecoMode ? 'bg-nestora-green/50' : 'bg-white/25'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                    ecoMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
              <span className="whitespace-nowrap">
                {ecoMode ? 'Tasarruf Modunu Kapat' : 'Tasarruf Modunu Aç'}
              </span>
            </button>
          </div>
        </div>

        {/* Tasarruf Modu Sonuç Özeti ve Gerekçeli Cihaz Listesi */}
        {ecoMode && ecoSummary && (
          <div className="mt-6 pt-6 border-t border-green-200 dark:border-green-800/80 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-green-200 dark:border-green-800/70">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Aylık Tasarruf
                </span>
                <p className="font-mono-num text-2xl font-bold text-nestora-green-dark dark:text-nestora-green mt-1">
                  {formatTurkishNumber(ecoSummary.savedMonthlyTry, 1)} ₺
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-green-200 dark:border-green-800/70">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Enerji Kazancı
                </span>
                <p className="font-mono-num text-2xl font-bold text-nestora-green-dark dark:text-nestora-green mt-1">
                  {formatTurkishNumber(ecoSummary.savedMonthlyKwh, 1)} kWh
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-green-200 dark:border-green-800/70">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Karbon Azaltımı
                </span>
                <p className="font-mono-num text-2xl font-bold text-nestora-green-dark dark:text-nestora-green mt-1">
                  {formatTurkishNumber(ecoSummary.savedCo2Kg, 1)} kg CO₂
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-green-200 dark:border-green-800/70">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                  Fatura Tahmini Geçişi
                </span>
                <p className="font-mono-num text-base font-bold text-slate-900 dark:text-white mt-1.5">
                  <span className="line-through text-slate-400 mr-1.5">
                    {formatTurkishNumber(ecoSummary.previousMonthlyBill, 0)} ₺
                  </span>
                  →{' '}
                  <span className="text-nestora-green-dark dark:text-nestora-green">
                    <AnimatedNumber value={estimatedMonthlyBill} decimals={0} /> ₺
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Otomatik Uygulanan Cihaz İşlemleri ({ecoSummary.actions.length})
              </h3>
              {ecoSummary.actions.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Tüm boşta cihazlar zaten kapalı ve klima optimum sıcaklıktaydı.
                </p>
              ) : (
                <ul className="divide-y divide-green-200/70 dark:divide-green-900/60 bg-white dark:bg-slate-900 border border-green-200 dark:border-green-800/70 rounded-xl px-4">
                  {ecoSummary.actions.map((act) => (
                    <li
                      key={act.deviceId}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-sm"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {act.deviceName}:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {act.reason}
                        </span>
                        <span className="text-nestora-green-dark dark:text-nestora-green font-medium">
                          {' '}
                          → {act.actionText}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-nestora-green-dark dark:text-nestora-green shrink-0">
                        {act.deltaWatts} W
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Çevresel Etki ve Karbon Ayak İzi Göstergesi */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-green-50 dark:bg-green-950/70 text-nestora-green-dark dark:text-nestora-green flex items-center justify-center shrink-0">
            <Trees className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Aylık Karbon Ayak İzi: <AnimatedNumber value={monthlyCo2Kg} decimals={1} /> kg CO₂
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {monthlyCo2Kg <= 0 ? (
                'Şu an elektrik tüketimi kaynaklı aktif karbon salımı görünmüyor.'
              ) : (
                <>
                  Mevcut aylık elektrik tüketiminizin doğaya etkisini dengelemek için yaklaşık{' '}
                  <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-300">
                    {treesEquivalent} olgun ağaç
                  </span>{' '}
                  gereklidir.
                </>
              )}
            </p>
          </div>
        </div>
        <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
          Yıllık tahmin: {formatTurkishNumber(annualCo2Kg, 0)} kg CO₂
        </div>
      </section>

      {/* Öneri Başlığı ve Toplu Uygulama */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Verilere Dayalı Öneriler
          </h3>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 font-mono-num mt-0.5">
            {totalPotentialTry > 0
              ? `Bekleyen potansiyel: ~${formatTurkishNumber(totalPotentialKwh, 1)} kWh · ~${formatTurkishNumber(totalPotentialTry, 0)} ₺/ay`
              : 'Tüm öneriler şu anda uygulanmış durumda'}
          </p>
        </div>

        {pendingRecs.length > 0 && (
          <button
            type="button"
            onClick={applyAllRecommendations}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-nestora-green-dark hover:bg-green-900 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Tüm Önerileri Uygula ({pendingRecs.length})</span>
          </button>
        )}
      </div>

      {/* Öneri Kartları */}
      {devices.length === 0 || recommendations.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Analiz edilecek aktif cihaz bulunmuyor.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <article
              key={rec.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                rec.isApplied
                  ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {rec.title}
                  </h4>
                  {rec.isApplied ? (
                    <CheckCircle2 className="w-5 h-5 text-nestora-green-dark dark:text-nestora-green shrink-0" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-nestora-teal-dark dark:text-teal-400 shrink-0" />
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {rec.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs font-mono-num">
                  <span className="font-semibold text-nestora-green-dark dark:text-nestora-green">
                    +{formatTurkishNumber(rec.estimatedMonthlySavingsTry, 0)} ₺/ay
                  </span>
                  <span className="text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-nestora-teal-dark dark:text-teal-400" />
                    {formatTurkishNumber(rec.estimatedMonthlyKwh, 1)} kWh/ay
                  </span>
                </div>

                <button
                  type="button"
                  disabled={rec.isApplied}
                  onClick={() => applyRecommendation(rec.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    rec.isApplied
                      ? 'bg-green-50 dark:bg-green-950/50 text-nestora-green-dark dark:text-nestora-green cursor-default'
                      : 'bg-slate-900 dark:bg-nestora-teal hover:bg-slate-800 dark:hover:bg-nestora-teal-dark text-white cursor-pointer'
                  }`}
                >
                  {rec.actionLabel}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Etki Geçmişi */}
      <ImpactHistoryPanel />

      {/* Karar Akışı Son Adım */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Ne yapmak istiyorsun?
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Tasarruf Modunu kullanabilir, panelden bir cihazı tamamen kapatabilir veya oturumu sonlandırabilirsiniz.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ana Panele Dön (Cihaz Kapat)</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>İşlemi Sonlandır & Çıkış Yap</span>
          </button>
        </div>
      </section>
    </div>
  );
};
