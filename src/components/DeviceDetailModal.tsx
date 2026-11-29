import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  Clock,
  Minus,
  Plus,
  Power,
  PowerOff,
  Thermometer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { useSmartHome } from '../context/SmartHomeContext';
import { DEVICE_TYPE_LABELS } from '../data/mockData';
import {
  formatOpenDuration,
  formatTurkishNumber,
  getAcTemperatureComparison,
  getDeviceDailyKwh,
  getDeviceEffectiveWatts,
  getDeviceHourlySeries,
} from '../utils/energyCalculations';
import { DeviceIcon } from './DeviceIcon';

export const DeviceDetailModal: React.FC = () => {
  const {
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    toggleDevice,
    powerOffDeviceCompletely,
    reactivateDevice,
    setDeviceTemperature,
    commitTemperatureImpact,
    updateDeviceHours,
    removeCustomDevice,
    billBreakdown,
    theme,
    setActiveTab,
  } = useSmartHome();

  const device = devices.find((d) => d.id === selectedDeviceId);
  const initialTempRef = useRef<number | null>(null);
  const lastDeviceIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (device && device.id !== lastDeviceIdRef.current) {
      lastDeviceIdRef.current = device.id;
      initialTempRef.current = device.temperature ?? null;
    } else if (!device) {
      lastDeviceIdRef.current = null;
      initialTempRef.current = null;
    }
  }, [device]);

  useEffect(() => {
    if (!device) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedDeviceId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [device, setSelectedDeviceId]);

  const hourlySeries = useMemo(
    () => (device ? getDeviceHourlySeries(device) : []),
    [device]
  );

  if (!device) return null;

  const isDark = theme === 'dark';
  const currentWatts = getDeviceEffectiveWatts(device, 1);
  const dailyKwh = getDeviceDailyKwh(device);
  const effectiveRate = billBreakdown.effectiveUnitPrice;
  const isActive = device.isOn && !device.isHardPoweredOff;

  const baselineTemp = initialTempRef.current ?? device.temperature ?? 22;
  const { monthlyCost, deltaMonthlyCost: tempCostDelta } = getAcTemperatureComparison(
    device,
    baselineTemp,
    effectiveRate
  );

  const statusLabel = device.isHardPoweredOff
    ? 'Tamamen Kapalı (Ana Güç Kesik)'
    : device.isOn
    ? 'Açık · Aktif Çalışıyor'
    : 'Kapalı · Bekleme Modu';

  const handleStepTemp = (nextTemp: number) => {
    if (typeof device.temperature !== 'number') return;
    const clamped = Math.max(18, Math.min(28, nextTemp));
    setDeviceTemperature(device.id, clamped, true);
    initialTempRef.current = clamped;
  };

  const handleSliderRelease = () => {
    if (typeof device.temperature !== 'number') return;
    if (initialTempRef.current !== null && initialTempRef.current !== device.temperature) {
      commitTemperatureImpact(device.id, initialTempRef.current);
      initialTempRef.current = device.temperature;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => setSelectedDeviceId(null)}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Başlık */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                isActive
                  ? 'bg-teal-50 dark:bg-teal-950/70 text-nestora-teal-dark dark:text-teal-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <DeviceIcon type={device.type} className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2
                id="device-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white truncate"
              >
                {device.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {device.room} · {DEVICE_TYPE_LABELS[device.type]} · Nominal {device.basePowerWatts} W
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {device.isCustom && (
              <button
                type="button"
                onClick={() => removeCustomDevice(device.id)}
                aria-label="Cihazı kaldır"
                title="Özel cihazı kaldır"
                className="min-h-[44px] min-w-[44px] rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedDeviceId(null)}
              aria-label="Detay penceresini kapat"
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Gövde */}
        <div className="px-5 sm:px-6 py-5 space-y-5 overflow-y-auto">
          <div className="py-2.5 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cihaz Durumu
              </span>
              <span
                className={`text-xs font-semibold text-right ${
                  device.isHardPoweredOff
                    ? 'text-rose-600 dark:text-rose-400'
                    : isActive
                    ? 'text-nestora-green-dark dark:text-nestora-green'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {statusLabel}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-800/80">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Açık Kalma Süresi
              </span>
              <span className="text-xs font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                {formatOpenDuration(device.openMinutes, isActive, device.openSeconds ?? 0)}
              </span>
            </div>
          </div>

          {/* 3 Metrik Satırı */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 min-w-0">
              <div className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                <Zap className="w-3.5 h-3.5 text-nestora-teal-dark dark:text-teal-400 shrink-0" />
                <span className="truncate">Anlık Güç</span>
              </div>
              <p className="mt-1 font-mono-num text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {formatTurkishNumber(currentWatts, 0)} W
              </p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 min-w-0">
              <div className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5 text-nestora-teal-dark dark:text-teal-400 shrink-0" />
                <span className="truncate">Günlük</span>
              </div>
              <p className="mt-1 font-mono-num text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {formatTurkishNumber(dailyKwh, 2)} kWh
              </p>
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 min-w-0">
              <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 block truncate">
                Aylık Tahmin
              </span>
              <p className="mt-1 font-mono-num text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {formatTurkishNumber(monthlyCost, 1)} ₺
              </p>
            </div>
          </div>

          {/* Saatlik Yük Profili Mini Grafik */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                24 Saatlik Tüketim Profili (kWh)
              </span>
              <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                {formatTurkishNumber(dailyKwh, 2)} kWh/gün
              </span>
            </div>
            <div className="h-24 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlySeries}>
                  <XAxis
                    dataKey="label"
                    fontSize={10}
                    stroke={isDark ? '#94a3b8' : '#64748b'}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [`${val} kWh`, 'Tüketim']}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '10px',
                      fontSize: '11px',
                    }}
                  />
                  <Bar
                    dataKey="kwh"
                    fill={isActive ? '#009689' : '#94a3b8'}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Günlük Kullanım Süresi Ayarı */}
          <div className="flex items-center justify-between gap-4 py-3 border-y border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Günlük Kullanım Süresi
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ortalama aktif çalışma saati
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateDeviceHours(device.id, device.dailyHours - 0.5)}
                aria-label="Günlük süreyi azalt"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono-num text-sm font-semibold w-16 text-center text-slate-900 dark:text-white">
                {formatTurkishNumber(device.dailyHours, 1)} sa
              </span>
              <button
                type="button"
                onClick={() => updateDeviceHours(device.id, device.dailyHours + 0.5)}
                aria-label="Günlük süreyi artır"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Klima Sıcaklık Kontrolü + Canlı Maliyet Farkı */}
          {device.type === 'ac' && typeof device.temperature === 'number' && (
            <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                  <Thermometer className="w-4 h-4 text-nestora-teal-dark dark:text-teal-400" />
                  <span>Hedef Sıcaklık</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepTemp(device.temperature! - 1)}
                    aria-label="Sıcaklığı 1 derece düşür"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num text-base font-bold text-nestora-teal-dark dark:text-teal-300 w-12 text-center">
                    {device.temperature}°C
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepTemp(device.temperature! + 1)}
                    aria-label="Sıcaklığı 1 derece artır"
                    className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={18}
                max={28}
                step={1}
                value={device.temperature}
                onChange={(e) => setDeviceTemperature(device.id, Number(e.target.value), false)}
                onMouseUp={handleSliderRelease}
                onTouchEnd={handleSliderRelease}
                onKeyUp={handleSliderRelease}
                aria-label="Klima sıcaklığı"
                className="w-full accent-nestora-teal cursor-pointer h-2"
              />

              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>18°C (Yüksek Güç)</span>
                <span>24°C (Önerilen)</span>
                <span>28°C</span>
              </div>

              <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Bu ayarla aylık tahmini maliyet:{' '}
                </span>
                <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                  {formatTurkishNumber(monthlyCost, 1)} ₺
                </span>{' '}
                {tempCostDelta !== 0 && (
                  <span
                    className={`font-mono-num font-semibold ${
                      tempCostDelta < 0
                        ? 'text-nestora-green-dark dark:text-nestora-green'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    (şu andan{' '}
                    {tempCostDelta < 0
                      ? `−${formatTurkishNumber(Math.abs(tempCostDelta), 1)}`
                      : `+${formatTurkishNumber(tempCostDelta, 1)}`}{' '}
                    ₺)
                  </span>
                )}
              </div>
            </div>
          )}

          {device.note && (
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Not: {device.note}
            </p>
          )}
        </div>

        {/* Alt Aksiyon Butonları */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {device.isHardPoweredOff ? (
              <button
                type="button"
                onClick={() => reactivateDevice(device.id)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Power className="w-4 h-4" />
                <span>Cihazı Aktifleştir</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toggleDevice(device.id)}
                className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  device.isOn
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200'
                    : 'bg-nestora-teal hover:bg-nestora-teal-dark text-white'
                }`}
              >
                <Power className="w-4 h-4" />
                <span>{device.isOn ? 'Cihazı Kapat' : 'Cihazı Aç'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={device.isHardPoweredOff}
              onClick={() => powerOffDeviceCompletely(device.id)}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 border transition-colors ${
                device.isHardPoweredOff
                  ? 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                  : 'border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 cursor-pointer'
              }`}
            >
              <PowerOff className="w-4 h-4" />
              <span>Cihazı Tamamen Kapat</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedDeviceId(null);
              setActiveTab('energy');
            }}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-nestora-teal-dark dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Enerji Tüketimini ve Faturayı Görüntüle</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
