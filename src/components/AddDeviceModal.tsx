import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import {
  DEFAULT_SPECS_BY_TYPE,
  DEVICE_TYPE_LABELS,
  ROOM_OPTIONS,
} from '../data/mockData';
import { DeviceType, RoomName } from '../types/smartHome';

interface AddDeviceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddDeviceModal: React.FC<AddDeviceModalProps> = ({ isOpen, onClose }) => {
  const { addDevice } = useSmartHome();

  const [name, setName] = useState('');
  const [room, setRoom] = useState<RoomName>('Salon');
  const [type, setType] = useState<DeviceType>('light');
  const [wattsInput, setWattsInput] = useState<string>(String(DEFAULT_SPECS_BY_TYPE.light.watts));
  const [hoursInput, setHoursInput] = useState<string>(
    String(DEFAULT_SPECS_BY_TYPE.light.dailyHours)
  );
  const [isOn, setIsOn] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: DeviceType) => {
    setType(nextType);
    const defaults = DEFAULT_SPECS_BY_TYPE[nextType];
    setWattsInput(String(defaults.watts));
    setHoursInput(String(defaults.dailyHours));
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Lütfen cihaz adını girin.');
      return;
    }

    const parsedWatts = Number(wattsInput);
    if (!Number.isFinite(parsedWatts) || parsedWatts < 1 || parsedWatts > 5000) {
      setError('Güç değeri 1 ile 5000 W arasında olmalıdır.');
      return;
    }

    const parsedHours = Number(hoursInput);
    if (!Number.isFinite(parsedHours) || parsedHours < 0.5 || parsedHours > 24) {
      setError('Günlük kullanım süresi 0.5 ile 24 saat arasında olmalıdır.');
      return;
    }

    addDevice({
      name: name.trim(),
      room,
      type,
      basePowerWatts: Math.round(parsedWatts),
      dailyHours: Number(parsedHours.toFixed(1)),
      isOn,
      temperature: type === 'ac' ? 23 : undefined,
    });

    setName('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-device-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2
            id="add-device-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Yeni Akıllı Cihaz Ekle
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="new-device-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cihaz Adı
            </label>
            <input
              id="new-device-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Örn. Çalışma Masası LED Lambası"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="new-device-room"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Oda
              </label>
              <select
                id="new-device-room"
                value={room}
                onChange={(e) => setRoom(e.target.value as RoomName)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
              >
                {ROOM_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-device-type"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cihaz Türü
              </label>
              <select
                id="new-device-type"
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as DeviceType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
              >
                {(Object.keys(DEVICE_TYPE_LABELS) as DeviceType[]).map((t) => (
                  <option key={t} value={t}>
                    {DEVICE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="new-device-watts"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Güç (Watt)
              </label>
              <input
                id="new-device-watts"
                type="number"
                min={1}
                max={5000}
                value={wattsInput}
                onChange={(e) => {
                  setWattsInput(e.target.value);
                  if (error) setError('');
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-device-hours"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Günlük Saat
              </label>
              <input
                id="new-device-hours"
                type="number"
                step="0.5"
                min={0.5}
                max={24}
                value={hoursInput}
                onChange={(e) => {
                  setHoursInput(e.target.value);
                  if (error) setError('');
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
              />
            </div>
          </div>

          <label className="flex items-center justify-between py-2 min-h-[44px] cursor-pointer">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Eklendikten hemen sonra açık başlasın
            </span>
            <input
              type="checkbox"
              checked={isOn}
              onChange={(e) => setIsOn(e.target.checked)}
              className="w-5 h-5 accent-nestora-teal rounded cursor-pointer"
            />
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Cihazı Ekle</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
