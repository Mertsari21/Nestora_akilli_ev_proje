import React, { useEffect, useState } from 'react';
import { Clock, Play, Plus, Trash2 } from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { AUTOMATION_ACTION_LABELS } from '../data/mockData';
import { AutomationActionType } from '../types/smartHome';

export const AutomationRulesPanel: React.FC = () => {
  const {
    devices,
    automationRules,
    toggleAutomationRule,
    addAutomationRule,
    deleteAutomationRule,
    runAutomationRuleNow,
  } = useSmartHome();

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [time, setTime] = useState('22:00');
  const [daysLabel, setDaysLabel] = useState('Her gün');
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '');
  const [action, setAction] = useState<AutomationActionType>('hard_off');

  useEffect(() => {
    if (devices.length === 0) {
      setDeviceId('');
      return;
    }
    if (!devices.some((d) => d.id === deviceId)) {
      setDeviceId(devices[0].id);
    }
  }, [devices, deviceId]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !deviceId) return;
    addAutomationRule({
      name: name.trim(),
      time,
      daysLabel,
      deviceId,
      action,
    });
    setName('');
    setIsAdding(false);
  };

  return (
    <section aria-label="Zamanlama Kuralları" className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Zamanlama ve Otomasyon Kuralları
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Belirlenen saatlerde cihazları otomatik yönetin veya &ldquo;Şimdi Simüle Et&rdquo; ile etkisini anında görün
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAdding((v) => !v)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isAdding ? 'Formu Kapat' : 'Yeni Kural Ekle'}</span>
          </button>
        </div>

        {/* Yeni Kural Formu */}
        {isAdding && (
          <form
            onSubmit={handleCreate}
            className="py-4 border-b border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div className="space-y-1">
              <label
                htmlFor="rule-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Kural Adı
              </label>
              <input
                id="rule-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn. Gece TV Kapat"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="rule-device"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Cihaz
              </label>
              <select
                id="rule-device"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="rule-action"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                İşlem
              </label>
              <select
                id="rule-action"
                value={action}
                onChange={(e) => setAction(e.target.value as AutomationActionType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              >
                {(Object.keys(AUTOMATION_ACTION_LABELS) as AutomationActionType[]).map(
                  (actKey) => (
                    <option key={actKey} value={actKey}>
                      {AUTOMATION_ACTION_LABELS[actKey]}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label
                  htmlFor="rule-time"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Saat
                </label>
                <input
                  id="rule-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="rule-days"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Tekrar
                </label>
                <select
                  id="rule-days"
                  value={daysLabel}
                  onChange={(e) => setDaysLabel(e.target.value)}
                  className="w-full min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                >
                  <option value="Her gün">Her gün</option>
                  <option value="Hafta içi">Hafta içi</option>
                  <option value="Hafta sonu">Hafta sonu</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-nestora-teal text-white text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Kuralı Kaydet
            </button>
          </form>
        )}

        {/* Kurallar Listesi */}
        {automationRules.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Tanımlı zamanlama kuralı yok. Yeni bir kural ekleyebilirsiniz.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {automationRules.map((rule) => {
              const targetDevice = devices.find((d) => d.id === rule.deviceId);
              return (
                <div
                  key={rule.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-start md:items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-mono-num text-sm font-bold text-nestora-teal-dark dark:text-teal-400">
                          {rule.time}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {rule.name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {targetDevice?.name ?? 'Cihaz'} · {AUTOMATION_ACTION_LABELS[rule.action]} ·{' '}
                        {rule.daysLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-0 md:pl-0">
                    <button
                      type="button"
                      onClick={() => runAutomationRuleNow(rule.id)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-nestora-teal-dark dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Şimdi Simüle Et</span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.enabled}
                      aria-label={`${rule.name} kuralını ${rule.enabled ? 'pasif yap' : 'aktif yap'}`}
                      onClick={() => toggleAutomationRule(rule.id)}
                      className="min-h-[44px] min-w-[48px] flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                          rule.enabled
                            ? 'bg-nestora-teal dark:bg-nestora-teal'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                            rule.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteAutomationRule(rule.id)}
                      aria-label={`${rule.name} kuralını sil`}
                      className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
