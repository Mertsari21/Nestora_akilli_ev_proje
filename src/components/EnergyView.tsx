import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Download,
  LogOut,
  SlidersHorizontal,
  Target,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSmartHome } from '../context/SmartHomeContext';
import { TURKEY_TARIFF } from '../data/mockData';
import { TimePeriod } from '../types/smartHome';
import {
  buildDeviceDistribution,
  buildRoomBreakdown,
  buildTimeSeriesFromDevices,
  calculateBudgetStatus,
  calculateEcoComparison,
  formatTurkishNumber,
  getDeviceDailyKwh,
  getDeviceEffectiveWatts,
} from '../utils/energyCalculations';
import { AnimatedNumber } from './AnimatedNumber';

const DONUT_COLORS = [
  '#009689',
  '#6BBF59',
  '#F59E0B',
  '#0284c7',
  '#14b8a6',
  '#6366f1',
  '#64748b',
  '#ec4899',
  '#8b5cf6',
  '#2E7D20',
];

export const EnergyView: React.FC = () => {
  const {
    devices,
    todayKwh,
    liveTotalKw,
    billBreakdown,
    unitPrice,
    setUnitPrice,
    householdProfile,
    updateHouseholdProfile,
    theme,
    setActiveTab,
    logout,
    showToast,
  } = useSmartHome();

  const [period, setPeriod] = useState<TimePeriod>('daily');
  const [breakdownMode, setBreakdownMode] = useState<'device' | 'room'>('device');
  const [unitPriceDraft, setUnitPriceDraft] = useState<string>(String(unitPrice));
  const [budgetDraft, setBudgetDraft] = useState<string>(
    String(householdProfile.monthlyBudgetTry)
  );

  useEffect(() => {
    setUnitPriceDraft(String(unitPrice));
  }, [unitPrice]);

  useEffect(() => {
    setBudgetDraft(String(householdProfile.monthlyBudgetTry));
  }, [householdProfile.monthlyBudgetTry]);

  const deviceEnergyKey = useMemo(
    () =>
      devices
        .map(
          (d) =>
            `${d.id}:${d.isOn}:${d.isHardPoweredOff}:${d.basePowerWatts}:${d.dailyHours}:${d.temperature ?? ''}:${d.name}:${d.room}`
        )
        .join('|'),
    [devices]
  );

  const energyRelevantDevices = useMemo(
    () => devices,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deviceEnergyKey]
  );

  const isDark = theme === 'dark';
  const axisStroke = isDark ? '#94a3b8' : '#64748b';
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';

  const chartData = useMemo(
    () => buildTimeSeriesFromDevices(energyRelevantDevices, period, unitPrice),
    [energyRelevantDevices, period, unitPrice]
  );

  const deviceDistribution = useMemo(
    () => buildDeviceDistribution(energyRelevantDevices, billBreakdown.effectiveUnitPrice),
    [energyRelevantDevices, billBreakdown.effectiveUnitPrice]
  );

  const roomDistribution = useMemo(
    () => buildRoomBreakdown(energyRelevantDevices, billBreakdown.effectiveUnitPrice),
    [energyRelevantDevices, billBreakdown.effectiveUnitPrice]
  );

  const ecoComparison = useMemo(
    () => calculateEcoComparison(energyRelevantDevices, unitPrice),
    [energyRelevantDevices, unitPrice]
  );

  const ecoSeriesMonthlyKwh = ecoComparison.after.monthlyKwh;
  const potentialMonthlySavings = Math.round(ecoComparison.savedMonthlyTry);

  const { ratio: budgetRatio, diff: budgetDiff, isOverBudget } = useMemo(
    () => calculateBudgetStatus(billBreakdown.totalBill, householdProfile.monthlyBudgetTry),
    [billBreakdown.totalBill, householdProfile.monthlyBudgetTry]
  );

  const handleUnitPriceInputChange = (raw: string) => {
    setUnitPriceDraft(raw);
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 10) {
      setUnitPrice(parsed);
    }
  };

  const handleUnitPriceBlur = () => {
    const parsed = parseFloat(unitPriceDraft);
    if (!Number.isFinite(parsed)) {
      setUnitPriceDraft(String(unitPrice));
      return;
    }
    const clamped = Math.max(0.5, Math.min(10, Number(parsed.toFixed(2))));
    setUnitPrice(clamped);
    setUnitPriceDraft(String(clamped));
  };

  const handleBudgetInputChange = (raw: string) => {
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

  // CSV Enerji Raporu İndir
  const handleExportCsv = () => {
    const headers = [
      'Cihaz Adı',
      'Oda',
      'Durum',
      'Anlık Güç (W)',
      'Günlük Saat',
      'Günlük Tüketim (kWh)',
      'Aylık Tüketim (kWh)',
      'Aylık Tahmini Maliyet (TL)',
    ];
    const rows = devices.map((d) => {
      const watts = getDeviceEffectiveWatts(d, 1);
      const daily = getDeviceDailyKwh(d);
      const monthly = Number((daily * 30).toFixed(1));
      const cost = Number((monthly * billBreakdown.effectiveUnitPrice).toFixed(2));
      const status = d.isHardPoweredOff ? 'Tamamen Kapalı' : d.isOn ? 'Açık' : 'Kapalı';
      return [
        `"${d.name}"`,
        `"${d.room}"`,
        `"${status}"`,
        watts,
        d.dailyHours.toFixed(1),
        daily.toFixed(2),
        monthly.toFixed(1),
        cost.toFixed(2),
      ].join(';');
    });

    const summaryRows = [
      '',
      `Toplam Aylık Tüketim (kWh);${billBreakdown.monthlyKwh}`,
      `Enerji Bedeli (TL);${(billBreakdown.tier1EnergyCost + billBreakdown.tier2EnergyCost).toFixed(2)}`,
      `Dağıtım Bedeli (TL);${billBreakdown.distributionCost.toFixed(2)}`,
      `Vergiler BTV+KDV (TL);${(billBreakdown.btvCost + billBreakdown.kdvCost).toFixed(2)}`,
      `Toplam Tahmini Fatura (TL);${billBreakdown.totalBill.toFixed(2)}`,
    ];

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows, ...summaryRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nestora-enerji-raporu.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('Enerji Raporu İndirildi', 'nestora-enerji-raporu.csv dosyası kaydedildi.', 'success');
  };

  const periodTitle =
    period === 'daily'
      ? 'Günlük Saatlik Tüketim: Şu An vs Tasarruf Modu (kWh)'
      : period === 'weekly'
      ? 'Haftalık Günlük Tüketim: Şu An vs Tasarruf Modu (kWh)'
      : 'Aylık Haftalık Tüketim: Şu An vs Tasarruf Modu (kWh)';

  return (
    <div className="space-y-6">
      {/* Başlık, Zaman Aralığı Seçimi ve CSV Raporu */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Enerji Tüketimi ve Fatura
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Grafikler cihazların güncel açık/kapalı, watt ve klima sıcaklığı durumundan canlı hesaplanır
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto max-w-full">
          <div
            role="tablist"
            aria-label="Zaman aralığı"
            className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-w-full overflow-x-auto"
          >
            {(
              [
                { id: 'daily', label: 'Günlük' },
                { id: 'weekly', label: 'Haftalık' },
                { id: 'monthly', label: 'Aylık' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={period === tab.id}
                onClick={() => setPeriod(tab.id)}
                className={`min-h-[44px] px-3.5 sm:px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  period === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>CSV İndir</span>
          </button>
        </div>
      </div>

      {/* Kademeli Fatura Hesaplayıcı + Bütçe Hedefi */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-nestora-teal-dark dark:text-teal-400">
                <Calculator className="w-4 h-4" />
                <span>Türkiye Mesken Kademeli Elektrik Tarifesi</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Tahmini Aylık Fatura Dökümü
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                Toplam {formatTurkishNumber(billBreakdown.monthlyKwh, 1)} kWh/ay ·{' '}
                {billBreakdown.tier2Kwh > 0
                  ? `1. Kademe (${formatTurkishNumber(billBreakdown.tier1Kwh, 1)} kWh) + 2. Kademe (${formatTurkishNumber(billBreakdown.tier2Kwh, 1)} kWh)`
                  : `1. Kademe içi (${formatTurkishNumber(billBreakdown.tier1Kwh, 1)} / ${TURKEY_TARIFF.TIER_1_LIMIT_KWH} kWh)`}
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="font-mono-num text-3xl sm:text-4xl font-bold text-nestora-teal-dark dark:text-teal-400">
                <AnimatedNumber value={billBreakdown.totalBill} decimals={2} /> ₺
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                Ort. efektif: {formatTurkishNumber(billBreakdown.effectiveUnitPrice, 2)} ₺/kWh
              </p>
            </div>
          </div>

          {/* Fatura Kalemleri Tablosu */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3.5 border-y border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Enerji Bedeli</span>
              <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-white mt-0.5 block">
                {formatTurkishNumber(
                  billBreakdown.tier1EnergyCost + billBreakdown.tier2EnergyCost,
                  2
                )}{' '}
                ₺
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Dağıtım Bedeli</span>
              <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-white mt-0.5 block">
                {formatTurkishNumber(billBreakdown.distributionCost, 2)} ₺
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Vergiler (BTV + KDV)
              </span>
              <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-white mt-0.5 block">
                {formatTurkishNumber(billBreakdown.btvCost + billBreakdown.kdvCost, 2)} ₺
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">2. Kademe Farkı</span>
              <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-white mt-0.5 block">
                {formatTurkishNumber(billBreakdown.tier2EnergyCost, 2)} ₺
              </span>
            </div>
          </div>

          {/* Ayarlanabilir Baz Birim Fiyat Kontrolü */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="unit-price-range"
                className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                <span>Baz 1. Kademe Birim Fiyatı (₺/kWh)</span>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="10"
                  value={unitPriceDraft}
                  onChange={(e) => handleUnitPriceInputChange(e.target.value)}
                  onBlur={handleUnitPriceBlur}
                  aria-label="Birim fiyat sayısal değer"
                  className="w-24 min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm font-semibold text-right text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">₺/kWh</span>
              </div>
            </div>

            <input
              id="unit-price-range"
              type="range"
              min={1.0}
              max={6.0}
              step={0.1}
              value={unitPrice}
              onChange={(e) => setUnitPrice(parseFloat(e.target.value))}
              className="w-full accent-nestora-teal cursor-pointer h-2"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Simülasyon sabit tarife katsayıları kullanılır. Güncel tarife için EPDK veya dağıtım şirketinizin resmi internet sitesine bakınız.
            </p>
          </div>
        </div>

        {/* Sağ Özet + Aylık Bütçe Hedefi */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Anlık Ev Yükü
              </p>
              <p className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white mt-1">
                <AnimatedNumber value={liveTotalKw} decimals={2} /> kW
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bugün toplam {formatTurkishNumber(todayKwh, 2)} kWh
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-nestora-teal-dark dark:text-teal-400 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="budget-target-input"
                className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                <Target className="w-4 h-4 text-nestora-teal-dark dark:text-teal-400" />
                <span>Aylık Bütçe Hedefi</span>
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="budget-target-input"
                  type="number"
                  min={100}
                  max={15000}
                  step={50}
                  value={budgetDraft}
                  onChange={(e) => handleBudgetInputChange(e.target.value)}
                  onBlur={handleBudgetBlur}
                  aria-label="Aylık bütçe hedefi"
                  className="w-24 min-h-[44px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-xs font-semibold text-right text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">₺</span>
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOverBudget ? 'bg-rose-500' : 'bg-nestora-green'
                }`}
                style={{ width: `${budgetRatio}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-mono-num">
              <span
                className={`font-semibold ${
                  isOverBudget
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-nestora-green-dark dark:text-nestora-green'
                }`}
              >
                {isOverBudget
                  ? `Bütçe aşımı: +${formatTurkishNumber(Math.abs(budgetDiff), 0)} ₺`
                  : `Hedefin altında: ${formatTurkishNumber(budgetDiff, 0)} ₺ kalan`}
              </span>
              <span className="text-slate-500 dark:text-slate-400">%{budgetRatio}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tasarruf Modu ile Kazanç Fırsatı
              </p>
              <p className="font-mono-num text-2xl font-bold text-nestora-green-dark dark:text-nestora-green mt-1">
                ~<AnimatedNumber value={potentialMonthlySavings} decimals={0} /> ₺/ay
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {potentialMonthlySavings > 0
                  ? `Tasarruf Modu ile aylık ~${formatTurkishNumber(ecoSeriesMonthlyKwh, 1)} kWh hedefi`
                  : 'Şu an optimum tasarruf seviyesindesiniz'}
              </p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-green-50 dark:bg-green-950/70 text-nestora-green-dark dark:text-nestora-green flex items-center justify-center shrink-0">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* Çizgi Grafik + Çubuk Grafik */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 min-w-0">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {periodTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bir cihazı kapattığınızda ilgili saat/gün değerleri anında düşer
            </p>
          </div>
          {devices.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Grafik verisi için kayıtlı cihaz bulunmuyor.
            </div>
          ) : (
            <div className="w-full h-72 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" stroke={axisStroke} fontSize={12} tickLine={false} />
                  <YAxis stroke={axisStroke} fontSize={12} tickLine={false} unit=" kWh" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="kwh"
                    name="Şu An (kWh)"
                    stroke="#009689"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ecoKwh"
                    name="Tasarruf Modu ile (kWh)"
                    stroke="#6BBF59"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 min-w-0">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Maliyet Karşılaştırması: Şu An vs Tasarruf Modu (₺)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Güncel aktif cihaz yüküne göre dönemsel maliyet farkı
            </p>
          </div>
          {devices.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Grafik verisi için kayıtlı cihaz bulunmuyor.
            </div>
          ) : (
            <div className="w-full h-72 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" stroke={axisStroke} fontSize={12} tickLine={false} />
                  <YAxis stroke={axisStroke} fontSize={12} tickLine={false} unit=" ₺" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="cost"
                    name="Şu An (₺)"
                    fill="#009689"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="ecoCost"
                    name="Tasarruf Modu ile (₺)"
                    fill="#6BBF59"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Cihaz ve Oda Bazlı Tüketim Dağılımı */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {breakdownMode === 'device'
                ? 'Cihaz Bazlı Tüketim Dağılımı'
                : 'Oda Bazlı Tüketim Dağılımı'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aktif cihazların günlük kWh payı ve aylık fatura katkısı
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 self-start">
            <button
              type="button"
              aria-pressed={breakdownMode === 'device'}
              onClick={() => setBreakdownMode('device')}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                breakdownMode === 'device'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Cihaz Bazlı
            </button>
            <button
              type="button"
              aria-pressed={breakdownMode === 'room'}
              onClick={() => setBreakdownMode('room')}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                breakdownMode === 'room'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Oda Bazlı
            </button>
          </div>
        </div>

        {breakdownMode === 'device' ? (
          deviceDistribution.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Şu an güç tüketen cihaz bulunmuyor.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dağılımı görmek için Ana Panelden bir veya daha fazla cihazı açabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 h-72 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deviceDistribution}
                      dataKey="dailyKwh"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={96}
                      paddingAngle={2}
                    >
                      {deviceDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.id}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown) => [`${value} kWh/gün`, 'Tüketim']}
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-7 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3">Cihaz</th>
                      <th className="py-2.5 px-3 text-right">Anlık Güç</th>
                      <th className="py-2.5 px-3 text-right">Günlük</th>
                      <th className="py-2.5 pl-3 text-right">Aylık Pay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                    {deviceDistribution.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-white truncate">
                                {row.name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {row.room}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatTurkishNumber(row.watts, 0)} W
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatTurkishNumber(row.dailyKwh, 2)} kWh
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono-num font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatTurkishNumber(row.monthlyCost, 1)} ₺
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : devices.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Kayıtlı cihaz bulunmuyor.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 h-72 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={roomDistribution}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" stroke={axisStroke} fontSize={11} unit=" kWh" />
                  <YAxis
                    type="category"
                    dataKey="room"
                    stroke={axisStroke}
                    fontSize={12}
                    width={96}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [`${val} kWh/gün`, 'Günlük Tüketim']}
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="dailyKwh"
                    name="Günlük (kWh)"
                    fill="#009689"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3">Oda</th>
                    <th className="py-2.5 px-3 text-right">Aktif</th>
                    <th className="py-2.5 px-3 text-right">Anlık Güç</th>
                    <th className="py-2.5 px-3 text-right">Günlük</th>
                    <th className="py-2.5 pl-3 text-right">Aylık Pay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {roomDistribution.map((r) => (
                    <tr key={r.room} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                        {r.room}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-600 dark:text-slate-400">
                        {r.activeCount}/{r.deviceCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {formatTurkishNumber(r.totalWatts, 0)} W
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {formatTurkishNumber(r.dailyKwh, 2)} kWh
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono-num font-semibold text-slate-900 dark:text-white">
                        {formatTurkishNumber(r.monthlyCost, 1)} ₺
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Karar Akışı (Decision Flow) CTA */}
      <section className="bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/60 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Tasarruf önerilerini incelemek istiyor musun?
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Cihaz verilerinize göre hazırlanan önerilerle tahmini aylık faturanızı hemen düşürebilir veya işlemi sonlandırabilirsiniz.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Hayır, İşlemi Sonlandır</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('savings')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <span>Evet, Tasarruf Önerilerini İncele</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
