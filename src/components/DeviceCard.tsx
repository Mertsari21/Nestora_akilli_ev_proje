import React from 'react';
import { ChevronRight, Clock } from 'lucide-react';
import { DEVICE_TYPE_LABELS } from '../data/mockData';
import { Device } from '../types/smartHome';
import {
  formatOpenDuration,
  getDeviceEffectiveWatts,
} from '../utils/energyCalculations';
import { DeviceIcon } from './DeviceIcon';

interface DeviceCardProps {
  device: Device;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
}

export const DeviceCard: React.FC<DeviceCardProps> = React.memo(
  ({ device, onSelect, onToggle }) => {
    const effectiveWatts = getDeviceEffectiveWatts(device, 1);
    const isActive = device.isOn && !device.isHardPoweredOff;
    const openDurationLabel = formatOpenDuration(
      device.openMinutes,
      isActive,
      device.openSeconds ?? 0
    );

    const statusText = device.isHardPoweredOff
      ? 'Tamamen Kapalı'
      : device.isOn
      ? 'Açık'
      : 'Kapalı';

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(device.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(device.id);
          }
        }}
        aria-label={`${device.name} detaylarını aç`}
        className={`group rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nestora-teal ${
          isActive
            ? 'bg-white dark:bg-slate-900 border-nestora-teal/35 dark:border-nestora-teal/40 shadow-sm hover:border-nestora-teal'
            : 'bg-white/75 dark:bg-slate-900/75 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
        }`}
      >
        {/* Üst Satır: İkon + Aç/Kapat Anahtarı */}
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isActive
                ? 'bg-nestora-teal/10 dark:bg-teal-950/70 text-nestora-teal-dark dark:text-teal-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <DeviceIcon type={device.type} className="w-5 h-5" />
          </div>

          {/* Dokunmatik Dostu Toggle Switch (>= 44px hit alanı) */}
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label={`${device.name} ${isActive ? 'kapat' : 'aç'}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(device.id);
            }}
            className="min-h-[44px] min-w-[52px] flex items-center justify-end cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nestora-teal rounded-lg"
          >
            <span
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                isActive
                  ? 'bg-nestora-teal'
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

        {/* Orta Satır: Başlık, Kutusuz Metadata ve Açık Kalma Süresi */}
        <div className="space-y-1.5 min-w-0">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
            {device.name}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span>{device.room}</span>
            <span aria-hidden="true">·</span>
            <span>{DEVICE_TYPE_LABELS[device.type]}</span>
            {device.type === 'ac' && typeof device.temperature === 'number' && isActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-nestora-teal-dark dark:text-teal-300 font-medium">
                  {device.temperature}°C
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono-num">
            <Clock
              className={`w-3.5 h-3.5 shrink-0 ${
                isActive ? 'text-nestora-teal-dark dark:text-teal-400' : 'text-slate-400'
              }`}
            />
            <span className="truncate">{openDurationLabel}</span>
          </div>
        </div>

        {/* Alt Satır: Anlık Güç (W) + Durum Metni */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="font-mono-num text-lg font-semibold text-slate-900 dark:text-white">
              {effectiveWatts.toLocaleString('tr-TR')}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">W</span>
          </div>

          <div className="flex items-center gap-1 text-xs font-medium">
            <span
              className={
                device.isHardPoweredOff
                  ? 'text-rose-700 dark:text-rose-400'
                  : isActive
                  ? 'text-nestora-green-dark dark:text-nestora-green'
                  : 'text-slate-500 dark:text-slate-400'
              }
            >
              {statusText}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>
    );
  }
);

DeviceCard.displayName = 'DeviceCard';
