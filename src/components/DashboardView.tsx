import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cpu,
  DoorOpen,
  Flame,
  Home,
  MoonStar,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  Zap,
} from 'lucide-react';
import { useSmartHome } from '../context/SmartHomeContext';
import { ROOM_FILTERS, SMART_SCENES } from '../data/mockData';
import { DashboardSubView, RoomName, SceneId } from '../types/smartHome';
import { formatTurkishNumber } from '../utils/energyCalculations';
import { AddDeviceModal } from './AddDeviceModal';
import { AnimatedNumber } from './AnimatedNumber';
import { AutomationRulesPanel } from './AutomationRulesPanel';
import { DeviceCard } from './DeviceCard';
import { DeviceDetailModal } from './DeviceDetailModal';
import { ImpactHistoryPanel } from './ImpactHistoryPanel';
import { RoomsOverview } from './RoomsOverview';

const SCENE_ICONS: Record<SceneId, React.FC<{ className?: string }>> = {
  home: Home,
  away: DoorOpen,
  sleep: MoonStar,
  vacation: Plane,
};

export const DashboardView: React.FC = () => {
  const {
    devices,
    setSelectedDeviceId,
    toggleDevice,
    liveTotalWatts,
    liveTotalKw,
    todayKwh,
    estimatedMonthlyBill,
    activeDeviceCount,
    ecoMode,
    activeScene,
    activateScene,
    automationRules,
    isLoading,
    refreshSimulation,
    setActiveTab,
    lastImpact,
    householdProfile,
  } = useSmartHome();

  const [subView, setSubView] = useState<DashboardSubView>('cards');
  const [selectedRoom, setSelectedRoom] = useState<'Tümü' | RoomName>('Tümü');
  const [statusFilter, setStatusFilter] = useState<'all' | 'on' | 'off'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const filteredDevices = useMemo(() => {
    return devices.filter((device) => {
      const matchesRoom = selectedRoom === 'Tümü' || device.room === selectedRoom;
      const isActive = device.isOn && !device.isHardPoweredOff;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'on' && isActive) ||
        (statusFilter === 'off' && !isActive);
      const matchesQuery =
        searchQuery.trim() === '' ||
        device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        device.room.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesRoom && matchesStatus && matchesQuery;
    });
  }, [devices, selectedRoom, statusFilter, searchQuery]);

  const clearFilters = () => {
    setSelectedRoom('Tümü');
    setStatusFilter('all');
    setSearchQuery('');
  };

  const renderDeltaBadge = (delta: number, unit: string, decimals = 0) => {
    if (!lastImpact || delta === 0) return null;
    const isDown = delta < 0;
    const formatted = formatTurkishNumber(Math.abs(delta), decimals);
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-mono-num font-semibold ${
          isDown
            ? 'text-nestora-green-dark dark:text-nestora-green'
            : 'text-rose-700 dark:text-rose-400'
        }`}
      >
        {isDown ? '▼' : '▲'} {isDown ? '−' : '+'}
        {formatted} {unit}
      </span>
    );
  };

  const enabledRulesCount = automationRules.filter((r) => r.enabled).length;

  return (
    <div className="space-y-6">
      {/* Sayfa Başlığı ve Aksiyonlar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {householdProfile.homeName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {householdProfile.homeType} · {activeDeviceCount} aktif cihaz{' '}
            {ecoMode ? '· Tasarruf Modu Aktif' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-nestora-teal-dark dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-950 text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Cihaz Ekle</span>
          </button>

          <button
            type="button"
            onClick={refreshSimulation}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Yenile</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('energy')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <span>Enerji & Fatura</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Üst Özet Kartlar (4 KPI — Animasyonlu Sayılar + ▲/▼ Fark Rozetleri) */}
      <section aria-label="Enerji Özeti" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Toplam Anlık Tüketim</span>
            <Zap className="w-4 h-4 text-nestora-teal-dark dark:text-teal-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <AnimatedNumber
                value={liveTotalKw}
                decimals={2}
                className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              />
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">kW</span>
            </div>
            {lastImpact && renderDeltaBadge(lastImpact.deltaWatts, 'W', 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {formatTurkishNumber(liveTotalWatts, 0)} W anlık yük
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Bugünkü Tüketim</span>
            <Activity className="w-4 h-4 text-nestora-green-dark dark:text-nestora-green" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <AnimatedNumber
                value={todayKwh}
                decimals={2}
                className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              />
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">kWh</span>
            </div>
            {lastImpact && renderDeltaBadge(lastImpact.deltaDailyKwh, 'kWh', 2)}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Günlük aktif kullanım toplamı
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tahmini Aylık Fatura</span>
            <Wallet className="w-4 h-4 text-nestora-amber" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <AnimatedNumber
                value={estimatedMonthlyBill}
                decimals={0}
                className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white"
              />
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">₺ / ay</span>
            </div>
            {lastImpact && renderDeltaBadge(lastImpact.deltaMonthlyBill, '₺', 1)}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Bütçe hedefi: {formatTurkishNumber(householdProfile.monthlyBudgetTry, 0)} ₺
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Aktif Cihaz Sayısı</span>
            <Cpu className="w-4 h-4 text-nestora-green-dark dark:text-nestora-green" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {activeDeviceCount}
            </span>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              / {devices.length} cihaz
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {enabledRulesCount} zamanlama kuralı aktif
          </p>
        </div>
      </section>

      {/* Akıllı Senaryolar (Tek Tıkla Ev Modları) */}
      <section aria-label="Akıllı Senaryolar" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
            Akıllı Ev Senaryoları
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tek dokunuşla tüm evi hazırlayın
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {SMART_SCENES.map((scene) => {
            const Icon = SCENE_ICONS[scene.id];
            const isSelected = activeScene === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => activateScene(scene.id)}
                className={`min-h-[60px] p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-teal-50 dark:bg-teal-950/50 border-nestora-teal dark:border-teal-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-nestora-teal text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {scene.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {scene.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Görünüm Sekmeleri (Cihaz Kartları / Oda Görünümü / Zamanlama Kuralları) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div
          role="tablist"
          aria-label="Panel görünümü"
          className="inline-flex max-w-full overflow-x-auto p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start"
        >
          {(
            [
              { id: 'cards', label: `Cihaz Kartları (${devices.length})` },
              { id: 'rooms', label: 'Oda Görünümü' },
              { id: 'automations', label: `Zamanlama (${automationRules.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={subView === tab.id}
              onClick={() => setSubView(tab.id)}
              className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                subView === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alt Görünüm İçeriği */}
      {subView === 'rooms' ? (
        <RoomsOverview />
      ) : subView === 'automations' ? (
        <AutomationRulesPanel />
      ) : (
        <>
          {/* Filtreleme ve Arama Çubuğu */}
          <section aria-label="Cihaz Filtreleri" className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                {ROOM_FILTERS.map((room) => {
                  const isSelected = selectedRoom === room;
                  return (
                    <button
                      key={room}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedRoom(room)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 dark:bg-nestora-teal text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {room}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="relative flex-1 min-w-[160px] md:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cihaz veya oda ara..."
                    aria-label="Cihaz veya oda ara"
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-nestora-teal/40"
                  />
                </div>

                <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0">
                  {(
                    [
                      { id: 'all', label: 'Tümü' },
                      { id: 'on', label: 'Açık' },
                      { id: 'off', label: 'Kapalı' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={statusFilter === tab.id}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`min-h-[44px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        statusFilter === tab.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Cihazlar Grid'i */}
          {isLoading ? (
            <div
              aria-label="Cihazlar yükleniyor"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse flex flex-col justify-between"
                >
                  <div className="flex justify-between">
                    <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="w-12 h-7 rounded-full bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              ))}
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <Flame className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Eşleşen cihaz bulunamadı
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Seçtiğiniz oda veya arama kriterlerine uygun akıllı cihaz görünmüyor. Tüm cihazları görmek için filtreleri sıfırlayın.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-nestora-teal hover:bg-nestora-teal-dark text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Filtreleri Temizle
              </button>
            </div>
          ) : (
            <section
              aria-label="Akıllı Cihazlar"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {filteredDevices.map((device) => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  onSelect={(id) => setSelectedDeviceId(id)}
                  onToggle={(id) => toggleDevice(id)}
                />
              ))}
            </section>
          )}
        </>
      )}

      {/* Etki Geçmişi Paneli */}
      <ImpactHistoryPanel />

      {/* Modallar */}
      <DeviceDetailModal />
      <AddDeviceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />
    </div>
  );
};
