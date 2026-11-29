import React from 'react';
import { History, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { formatTurkishNumber } from '../utils/energyCalculations';

function formatSigned(val: number, decimals = 0): string {
  const abs = formatTurkishNumber(Math.abs(val), decimals);
  if (val < 0) return `−${abs}`;
  if (val > 0) return `+${abs}`;
  return abs;
}

export const ImpactHistoryPanel: React.FC = () => {
  const { impactHistory, clearImpactHistory } = useSmartHome();

  return (
    <section
      aria-label="Etki Geçmişi"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2.5">
          <History className="w-5 h-5 text-nestora-teal dark:text-teal-400 shrink-0" />
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Etki Geçmişi
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Yaptığınız her işlemin zaman damgalı kWh ve ₺ faturaya etkisi
            </p>
          </div>
        </div>

        {impactHistory.length > 0 && (
          <button
            type="button"
            onClick={clearImpactHistory}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Temizle</span>
          </button>
        )}
      </div>

      {impactHistory.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
          Henüz işlem kaydı yok. Bir cihazı açıp kapattığınızda veya Tasarruf Modunu kullandığınızda etkiler burada listelenir.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
          {impactHistory.slice(0, 8).map((item) => {
            const isSaving =
              item.deltaMonthlyBill < 0 ||
              (item.deltaMonthlyBill === 0 && item.deltaWatts < 0);
            const isIncrease =
              item.deltaMonthlyBill > 0 ||
              (item.deltaMonthlyBill === 0 && item.deltaWatts > 0);

            return (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  {isSaving ? (
                    <TrendingDown className="w-4 h-4 text-nestora-green-dark dark:text-nestora-green shrink-0 mt-0.5 sm:mt-0" />
                  ) : isIncrease ? (
                    <TrendingUp className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
                  ) : (
                    <span className="w-4 h-4 inline-block shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {item.actionLabel}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                      {item.timestamp} · {item.beforeWatts} W → {item.afterWatts} W
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 font-mono-num text-xs font-semibold shrink-0 pl-6 sm:pl-0">
                  <span
                    className={
                      isSaving
                        ? 'text-nestora-green-dark dark:text-nestora-green'
                        : isIncrease
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }
                  >
                    {formatSigned(item.deltaDailyKwh, 2)} kWh/gün
                  </span>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                    |
                  </span>
                  <span
                    className={
                      isSaving
                        ? 'text-nestora-green-dark dark:text-nestora-green'
                        : isIncrease
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }
                  >
                    {isSaving ? '▼' : isIncrease ? '▲' : ''}{' '}
                    {formatSigned(item.deltaMonthlyBill, 1)} ₺/ay
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
