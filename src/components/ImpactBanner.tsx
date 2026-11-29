import React from 'react';
import { Minus, TrendingDown, TrendingUp, X } from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { formatTurkishNumber } from '../utils/energyCalculations';

function formatSigned(val: number, decimals = 0): string {
  const abs = formatTurkishNumber(Math.abs(val), decimals);
  if (val < 0) return `−${abs}`;
  if (val > 0) return `+${abs}`;
  return abs;
}

export const ImpactBanner: React.FC = () => {
  const { lastImpact, clearLastImpact } = useSmartHome();

  if (!lastImpact) return null;

  const isReduction =
    lastImpact.deltaMonthlyBill < 0 ||
    (lastImpact.deltaMonthlyBill === 0 && lastImpact.deltaWatts < 0);
  const isIncrease =
    lastImpact.deltaMonthlyBill > 0 ||
    (lastImpact.deltaMonthlyBill === 0 && lastImpact.deltaWatts > 0);

  const containerStyle = isReduction
    ? 'bg-nestora-green/12 dark:bg-emerald-950/40 border-nestora-green/45 dark:border-nestora-green/40 text-slate-900 dark:text-emerald-100'
    : isIncrease
    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80 text-rose-950 dark:text-rose-100'
    : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100';

  const iconWrapStyle = isReduction
    ? 'bg-nestora-green-dark text-white'
    : isIncrease
    ? 'bg-rose-600 text-white'
    : 'bg-slate-600 text-white';

  const metricHighlightStyle = isReduction
    ? 'text-nestora-green-dark dark:text-nestora-green'
    : isIncrease
    ? 'text-rose-700 dark:text-rose-300'
    : 'text-slate-700 dark:text-slate-300';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-5 rounded-2xl border p-4 transition-all ${containerStyle}`}
    >
      <div className="flex items-start sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconWrapStyle}`}
          >
            {isReduction ? (
              <TrendingDown className="w-5 h-5" />
            ) : isIncrease ? (
              <TrendingUp className="w-5 h-5" />
            ) : (
              <Minus className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
                Etki Özeti
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span className="text-xs font-mono-num opacity-75">{lastImpact.timestamp}</span>
            </div>
            <p className="text-sm sm:text-base font-semibold truncate mt-0.5">
              {lastImpact.actionLabel}:{' '}
              <span className={`font-mono-num font-bold ${metricHighlightStyle}`}>
                {formatSigned(lastImpact.deltaWatts)} W · günlük{' '}
                {formatSigned(lastImpact.deltaDailyKwh, 2)} kWh · aylık{' '}
                {formatSigned(lastImpact.deltaMonthlyBill, 1)} ₺
              </span>
            </p>
            <p className="text-xs opacity-80 font-mono-num mt-0.5">
              Önce: {formatTurkishNumber(lastImpact.beforeWatts)} W (
              {formatTurkishNumber(lastImpact.beforeMonthlyBill, 2)} ₺/ay) → Sonra:{' '}
              {formatTurkishNumber(lastImpact.afterWatts)} W (
              {formatTurkishNumber(lastImpact.afterMonthlyBill, 2)} ₺/ay)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearLastImpact}
          aria-label="Etki kartını kapat"
          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
