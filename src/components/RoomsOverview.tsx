import React from 'react';
import { Power, PowerOff } from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { DEVICE_TYPE_LABELS } from '../data/mockData';
import {
  buildRoomBreakdown,
  formatOpenDuration,
  formatTurkishNumber,
  getDeviceEffectiveWatts,
} from '../utils/energyCalculations';
import { DeviceIcon } from './DeviceIcon';

export const RoomsOverview: React.FC = () => {
  const {
    devices,
    billBreakdown,
    toggleRoomDevices,
    toggleDevice,
    setSelectedDeviceId,
  } = useSmartHome();

  if (devices.length === 0) {
    return (
      <section
        aria-label="Oda Bazlı Kontrol"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center"
      >
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Kayıtlı akıllı cihaz bulunmuyor.
        </p>
      </section>
    );
  }

  const roomSummaries = buildRoomBreakdown(devices, billBreakdown.effectiveUnitPrice);

  return (
    <section aria-label="Oda Bazlı Kontrol" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {roomSummaries.map((roomInfo) => {
        const roomDevices = devices.filter((d) => d.room === roomInfo.room);
        const hasActive = roomInfo.activeCount > 0;

        return (
          <div
            key={roomInfo.room}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            {/* Oda Başlığı ve Toplam Güç */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {roomInfo.room}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num mt-0.5">
                  {roomInfo.activeCount}/{roomInfo.deviceCount} aktif ·{' '}
                  {formatTurkishNumber(roomInfo.totalWatts, 0)} W ·{' '}
                  {formatTurkishNumber(roomInfo.dailyKwh, 2)} kWh/gün ·{' '}
                  {formatTurkishNumber(roomInfo.monthlyCost, 1)} ₺/ay
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={roomDevices.length === 0}
                  onClick={() => toggleRoomDevices(roomInfo.room, true)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                    roomDevices.length === 0
                      ? 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  <Power className="w-3.5 h-3.5 text-nestora-teal-dark dark:text-teal-400" />
                  <span>Odayı Aç</span>
                </button>

                <button
                  type="button"
                  disabled={!hasActive}
                  onClick={() => toggleRoomDevices(roomInfo.room, false)}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                    hasActive
                      ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer'
                      : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <PowerOff className="w-3.5 h-3.5" />
                  <span>Kapat</span>
                </button>
              </div>
            </div>

            {/* Oda Cihazları Listesi */}
            {roomDevices.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Bu odada kayıtlı cihaz bulunmuyor.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {roomDevices.map((dev) => {
                  const isActive = dev.isOn && !dev.isHardPoweredOff;
                  const watts = getDeviceEffectiveWatts(dev, 1);

                  return (
                    <div
                      key={dev.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDeviceId(dev.id)}
                        className="min-h-[44px] flex items-center gap-3 min-w-0 flex-1 text-left hover:opacity-80 cursor-pointer"
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-teal-50 dark:bg-teal-950/70 text-nestora-teal-dark dark:text-teal-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <DeviceIcon type={dev.type} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {dev.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {DEVICE_TYPE_LABELS[dev.type]} ·{' '}
                            <span className="font-mono-num">{watts} W</span> ·{' '}
                            <span className="font-mono-num">
                              {formatOpenDuration(dev.openMinutes, isActive, dev.openSeconds ?? 0)}
                            </span>
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        aria-label={`${dev.name} ${isActive ? 'kapat' : 'aç'}`}
                        onClick={() => toggleDevice(dev.id)}
                        className="min-h-[44px] min-w-[48px] flex items-center justify-end cursor-pointer"
                      >
                        <span
                          className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                            isActive
                              ? 'bg-nestora-teal dark:bg-nestora-teal'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                              isActive ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
};
