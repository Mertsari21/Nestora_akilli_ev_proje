import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_AUTOMATION_RULES,
  INITIAL_DEVICES,
  INITIAL_HOUSEHOLD_PROFILE,
  SMART_SCENES,
  TURKEY_TARIFF,
} from '../data/mockData';
import {
  applySceneToDevices,
  buildRecommendations,
  calculateEcoComparison,
  computeSnapshotMetrics,
  getDeviceEffectiveWatts,
  simulateEcoModeDevices,
} from '../utils/energyCalculations';
import {
  AppTab,
  AutomationRule,
  BillBreakdown,
  Device,
  EcoSummary,
  HouseholdProfile,
  ImpactRecord,
  NewAutomationRuleInput,
  NewDeviceInput,
  RoomName,
  SavingRecommendation,
  SceneId,
  SnapshotMetrics,
  ThemeMode,
  ToastMessage,
} from '../types/smartHome';

/**
 * Enerji simülasyonu zaman hızlandırma çarpanı:
 * Gerçek dünyada geçen her 1 saniye, kümülatif kWh sayacında simülasyon gereği
 * 60 saniyelik (1 dakikalık) tüketim artışı olarak yansıtılır.
 * Cihazların "açık kalma süresi" ise gerçek saat hızıyla (60 sn = 1 dk) artar.
 */
const SIMULATION_ENERGY_TIME_SCALE = 60;
const THEME_STORAGE_KEY = 'nestora_theme';

function readStoredTheme(): ThemeMode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    }
  } catch {
    // localStorage erişim kısıtı durumunda varsayılan temaya dön
  }
  return 'light';
}

interface SmartHomeContextValue {
  // Kimlik doğrulama
  isAuthenticated: boolean;
  userEmail: string;
  login: (email: string) => void;
  logout: () => void;

  // Navigasyon & Tema
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  theme: ThemeMode;
  toggleTheme: () => void;

  // Cihazlar ve İşlemler
  devices: Device[];
  selectedDeviceId: string | null;
  setSelectedDeviceId: (id: string | null) => void;
  toggleDevice: (id: string) => void;
  powerOffDeviceCompletely: (id: string) => void;
  reactivateDevice: (id: string) => void;
  setDeviceTemperature: (id: string, temperature: number, recordImpact?: boolean) => void;
  commitTemperatureImpact: (id: string, fromTemperature: number) => void;
  updateDeviceHours: (id: string, hours: number) => void;
  addDevice: (input: NewDeviceInput) => void;
  removeCustomDevice: (id: string) => void;
  toggleRoomDevices: (room: RoomName, turnOn: boolean) => void;

  // Akıllı Senaryolar & Otomasyon Kuralları
  activeScene: SceneId | null;
  activateScene: (sceneId: SceneId) => void;
  automationRules: AutomationRule[];
  toggleAutomationRule: (ruleId: string) => void;
  addAutomationRule: (input: NewAutomationRuleInput) => void;
  deleteAutomationRule: (ruleId: string) => void;
  runAutomationRuleNow: (ruleId: string) => void;

  // Tasarruf Modu ve Birim Fiyat
  ecoMode: boolean;
  ecoSummary: EcoSummary | null;
  toggleEcoMode: () => void;
  unitPrice: number;
  setUnitPrice: (price: number) => void;

  // Hane Profili & Bütçe Hedefi
  householdProfile: HouseholdProfile;
  updateHouseholdProfile: (patch: Partial<HouseholdProfile>) => void;

  // Canlı Enerji Metrikleri ve Kademeli Fatura
  liveTotalWatts: number;
  liveTotalKw: number;
  todayKwh: number;
  estimatedMonthlyKwh: number;
  estimatedMonthlyBill: number;
  billBreakdown: BillBreakdown;
  activeDeviceCount: number;

  // Önce/Sonra Etki Sistemi ve Geçmiş
  lastImpact: ImpactRecord | null;
  clearLastImpact: () => void;
  impactHistory: ImpactRecord[];
  clearImpactHistory: () => void;

  // Öneriler
  recommendations: SavingRecommendation[];
  applyRecommendation: (recId: string) => void;
  applyAllRecommendations: () => void;

  // Durum & Bildirimler
  isLoading: boolean;
  refreshSimulation: () => void;
  resetSimulation: () => void;
  toasts: ToastMessage[];
  showToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

const SmartHomeContext = createContext<SmartHomeContextValue | undefined>(undefined);

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const SmartHomeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string>('ahmet.yilmaz@nestora.tr');
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);

  const [devices, setDevices] = useState<Device[]>(() =>
    INITIAL_DEVICES.map((d) => ({ ...d }))
  );
  const [preEcoSnapshot, setPreEcoSnapshot] = useState<Device[] | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);

  const [activeScene, setActiveScene] = useState<SceneId | null>(null);
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>(
    INITIAL_AUTOMATION_RULES
  );
  const [householdProfile, setHouseholdProfile] = useState<HouseholdProfile>(
    INITIAL_HOUSEHOLD_PROFILE
  );

  const [ecoMode, setEcoMode] = useState<boolean>(false);
  const [ecoSummary, setEcoSummary] = useState<EcoSummary | null>(null);
  const [unitPrice, setUnitPriceState] = useState<number>(TURKEY_TARIFF.DEFAULT_UNIT_PRICE);

  // Saniyelik canlı dalgalanma çarpanı ve gün içi kümülatif sayaç
  const [jitterMap, setJitterMap] = useState<Record<string, number>>({});
  const [liveAccumulatedKwh, setLiveAccumulatedKwh] = useState<number>(0);

  // Önce/Sonra Etki Kartı & Etki Geçmişi
  const [lastImpact, setLastImpact] = useState<ImpactRecord | null>(null);
  const [impactHistory, setImpactHistory] = useState<ImpactRecord[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const refreshTimerRef = useRef<number | null>(null);

  // Mount sonu tüm bekleyen zamanlayıcıları temizle
  useEffect(() => {
    const toastTimers = toastTimersRef.current;
    return () => {
      toastTimers.forEach((timerId) => window.clearTimeout(timerId));
      toastTimers.clear();
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  // Tema sınıfını <html> üzerine uygula ve localStorage'a yaz
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      }
    } catch {
      // localStorage yazma hatası yoksayılır
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
      toastTimersRef.current.set(id, timerId);
    },
    []
  );

  /** İki cihaz anlık görüntüsü arasındaki farkı hesaplayıp Etki Kartı ve Etki Geçmişine işler */
  const recordImpact = useCallback(
    (actionLabel: string, before: SnapshotMetrics, after: SnapshotMetrics) => {
      const record: ImpactRecord = {
        id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatClockTime(new Date()),
        actionLabel,
        beforeWatts: before.totalWatts,
        afterWatts: after.totalWatts,
        deltaWatts: after.totalWatts - before.totalWatts,
        beforeDailyKwh: before.dailyKwh,
        afterDailyKwh: after.dailyKwh,
        deltaDailyKwh: Number((after.dailyKwh - before.dailyKwh).toFixed(2)),
        beforeMonthlyBill: before.bill.totalBill,
        afterMonthlyBill: after.bill.totalBill,
        deltaMonthlyBill: Number((after.bill.totalBill - before.bill.totalBill).toFixed(2)),
      };
      setLastImpact(record);
      setImpactHistory((prev) => [record, ...prev].slice(0, 30));
      return record;
    },
    []
  );

  const clearLastImpact = useCallback(() => {
    setLastImpact(null);
  }, []);

  const clearImpactHistory = useCallback(() => {
    setImpactHistory([]);
  }, []);

  // Saniyede bir canlı enerji tüketimi ve açık kalma süresi simülasyonu (W -> kW -> kWh & dk)
  const devicesRef = React.useRef<Device[]>(devices);
  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const timer = window.setInterval(() => {
      const snapshot = devicesRef.current;

      setJitterMap(() => {
        const next: Record<string, number> = {};
        for (const dev of snapshot) {
          next[dev.id] = 0.98 + Math.random() * 0.04;
        }
        return next;
      });

      const currentWatts = snapshot.reduce(
        (sum, d) => sum + getDeviceEffectiveWatts(d, 1),
        0
      );
      const deltaKwh = (currentWatts / 1000) * (1 / 3600) * SIMULATION_ENERGY_TIME_SCALE;
      setLiveAccumulatedKwh((prev) => prev + deltaKwh);

      // Açık kalma süresi gerçek zamanlı ilerler (60 gerçek saniye = +1 dakika)
      setDevices((prev) =>
        prev.map((d) => {
          if (!d.isOn || d.isHardPoweredOff) return d;
          const nextSec = (d.openSeconds ?? 0) + 1;
          if (nextSec >= 60) {
            return { ...d, openMinutes: d.openMinutes + 1, openSeconds: 0 };
          }
          return { ...d, openSeconds: nextSec };
        })
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isAuthenticated]);

  const login = useCallback(
    (email: string) => {
      const cleanEmail = email.trim() || 'ahmet.yilmaz@nestora.tr';
      setUserEmail(cleanEmail);
      setIsAuthenticated(true);
      setActiveTab('dashboard');
      showToast('Hoş geldiniz', `${cleanEmail} ile Nestora oturumu açıldı.`, 'info');
    },
    [showToast]
  );

  const logout = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    setIsLoading(false);
    setIsAuthenticated(false);
    setSelectedDeviceId(null);
    setActiveTab('dashboard');
    showToast('Oturum sonlandırıldı', 'Güvenli çıkış yapıldı.', 'info');
  }, [showToast]);

  const toggleDevice = useCallback(
    (id: string) => {
      const target = devices.find((d) => d.id === id);
      if (!target) return;

      const nextIsOn = !target.isOn;
      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) =>
        d.id === id
          ? { ...d, isOn: nextIsOn, isHardPoweredOff: false, openMinutes: 0, openSeconds: 0 }
          : d
      );
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(`${target.name} ${nextIsOn ? 'açıldı' : 'kapatıldı'}`, before, after);
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const powerOffDeviceCompletely = useCallback(
    (id: string) => {
      const target = devices.find((d) => d.id === id);
      if (!target || target.isHardPoweredOff) return;

      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) =>
        d.id === id
          ? { ...d, isOn: false, isHardPoweredOff: true, openMinutes: 0, openSeconds: 0 }
          : d
      );
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(`${target.name} tamamen kapatıldı`, before, after);
      showToast(
        `${target.name} tamamen kapatıldı`,
        'Bekleme (standby) dahil tüm güç akışı kesildi (0 W).',
        'success'
      );
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact, showToast]
  );

  const reactivateDevice = useCallback(
    (id: string) => {
      const target = devices.find((d) => d.id === id);
      if (!target) return;

      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) =>
        d.id === id
          ? { ...d, isHardPoweredOff: false, isOn: true, openMinutes: 0, openSeconds: 0 }
          : d
      );
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(`${target.name} aktifleştirildi`, before, after);
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const setDeviceTemperature = useCallback(
    (id: string, temperature: number, shouldRecordImpact = false) => {
      const clamped = Math.max(18, Math.min(28, temperature));
      const target = devices.find((d) => d.id === id);
      if (!target || target.temperature === clamped) return;

      const prevTemp = target.temperature ?? 22;
      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) =>
        d.id === id ? { ...d, temperature: clamped } : d
      );
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      if (shouldRecordImpact) {
        recordImpact(`${target.name} ${prevTemp}°C → ${clamped}°C`, before, after);
      }
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const commitTemperatureImpact = useCallback(
    (id: string, fromTemperature: number) => {
      const target = devices.find((d) => d.id === id);
      if (!target || typeof target.temperature !== 'number') return;
      if (target.temperature === fromTemperature) return;

      const beforeDevices = devices.map((d) =>
        d.id === id ? { ...d, temperature: fromTemperature } : d
      );
      const before = computeSnapshotMetrics(beforeDevices, unitPrice, liveAccumulatedKwh);
      const after = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);

      recordImpact(
        `${target.name} ${fromTemperature}°C → ${target.temperature}°C`,
        before,
        after
      );
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const updateDeviceHours = useCallback(
    (id: string, hours: number) => {
      const clamped = Math.max(0.5, Math.min(24, Number(hours.toFixed(1))));
      const target = devices.find((d) => d.id === id);
      if (!target || target.dailyHours === clamped) return;

      const prevHours = target.dailyHours;
      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) =>
        d.id === id ? { ...d, dailyHours: clamped } : d
      );
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      recordImpact(
        `${target.name} süre ${prevHours.toFixed(1)} → ${clamped.toFixed(1)} sa/gün`,
        before,
        after
      );
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const addDevice = useCallback(
    (input: NewDeviceInput) => {
      const newDev: Device = {
        id: `dev-custom-${Date.now()}`,
        name: input.name.trim(),
        room: input.room,
        type: input.type,
        basePowerWatts: Math.max(1, Math.round(input.basePowerWatts)),
        dailyHours: Math.max(0.5, Math.min(24, Number(input.dailyHours.toFixed(1)))),
        openMinutes: 0,
        openSeconds: 0,
        isOn: input.isOn,
        isHardPoweredOff: false,
        temperature: input.type === 'ac' ? input.temperature ?? 23 : undefined,
        isCustom: true,
        note: 'Kullanıcı tarafından eklendi',
      };

      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = [newDev, ...devices];
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(`Yeni cihaz eklendi: ${newDev.name}`, before, after);
      showToast(
        `${newDev.name} eklendi`,
        `${newDev.room} odasına ${newDev.basePowerWatts} W cihaz tanımlandı.`,
        'success'
      );
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact, showToast]
  );

  const removeCustomDevice = useCallback(
    (id: string) => {
      const target = devices.find((d) => d.id === id);
      if (!target) return;

      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.filter((d) => d.id !== id);
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setSelectedDeviceId(null);
      setAutomationRules((prev) => prev.filter((r) => r.deviceId !== id));
      recordImpact(`Cihaz kaldırıldı: ${target.name}`, before, after);
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const toggleRoomDevices = useCallback(
    (room: RoomName, turnOn: boolean) => {
      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) => {
        if (d.room !== room) return d;
        if (!turnOn && d.type === 'fridge') {
          return d;
        }
        return {
          ...d,
          isOn: turnOn,
          isHardPoweredOff: !turnOn,
          openMinutes: turnOn && d.isOn && !d.isHardPoweredOff ? d.openMinutes : 0,
          openSeconds: turnOn && d.isOn && !d.isHardPoweredOff ? (d.openSeconds ?? 0) : 0,
        };
      });
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(
        `${room} odası ${turnOn ? 'açıldı' : 'tamamen kapatıldı'}`,
        before,
        after
      );
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const activateScene = useCallback(
    (sceneId: SceneId) => {
      const sceneMeta = SMART_SCENES.find((s) => s.id === sceneId);
      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = applySceneToDevices(devices, sceneId);
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(sceneId);
      setEcoMode(false);
      setEcoSummary(null);
      recordImpact(
        `Senaryo uygulandı: ${sceneMeta?.label ?? sceneId}`,
        before,
        after
      );
    },
    [devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const toggleAutomationRule = useCallback((ruleId: string) => {
    setAutomationRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  const addAutomationRule = useCallback(
    (input: NewAutomationRuleInput) => {
      const rule: AutomationRule = {
        id: `rule-${Date.now()}`,
        name: input.name.trim(),
        time: input.time,
        daysLabel: input.daysLabel,
        deviceId: input.deviceId,
        action: input.action,
        enabled: true,
      };
      setAutomationRules((prev) => [rule, ...prev]);
      showToast('Zamanlama kuralı eklendi', `${rule.time} · ${rule.name}`, 'success');
    },
    [showToast]
  );

  const deleteAutomationRule = useCallback((ruleId: string) => {
    setAutomationRules((prev) => prev.filter((r) => r.id !== ruleId));
  }, []);

  const runAutomationRuleNow = useCallback(
    (ruleId: string) => {
      const rule = automationRules.find((r) => r.id === ruleId);
      if (!rule) return;
      const target = devices.find((d) => d.id === rule.deviceId);
      if (!target) return;

      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const nextDevices = devices.map((d) => {
        if (d.id !== rule.deviceId) return d;
        const wasActive = d.isOn && !d.isHardPoweredOff;
        if (rule.action === 'turn_on') {
          return {
            ...d,
            isOn: true,
            isHardPoweredOff: false,
            openMinutes: wasActive ? d.openMinutes : 0,
            openSeconds: wasActive ? (d.openSeconds ?? 0) : 0,
          };
        }
        if (rule.action === 'turn_off') {
          return {
            ...d,
            isOn: false,
            isHardPoweredOff: false,
            openMinutes: 0,
            openSeconds: 0,
          };
        }
        if (rule.action === 'hard_off') {
          return {
            ...d,
            isOn: false,
            isHardPoweredOff: true,
            openMinutes: 0,
            openSeconds: 0,
          };
        }
        return {
          ...d,
          isOn: true,
          isHardPoweredOff: false,
          temperature: 24,
          openMinutes: wasActive ? d.openMinutes : 0,
          openSeconds: wasActive ? (d.openSeconds ?? 0) : 0,
        };
      });
      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(`Kural simüle edildi: ${rule.name}`, before, after);
    },
    [automationRules, devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const updateHouseholdProfile = useCallback(
    (patch: Partial<HouseholdProfile>) => {
      setHouseholdProfile((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const setUnitPrice = useCallback((price: number) => {
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return;
    const clamped = Math.max(0.5, Math.min(10, Number(price.toFixed(2))));
    setUnitPriceState(clamped);
  }, []);

  // Cihaz enerji konfigürasyon imzası (openSeconds değişimlerinde gereksiz hesaplamayı önler)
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

  // Enerji hesaplamalarına etki eden cihaz alanları değiştiğinde güncellenir (openSeconds tiklerinde referans sabit kalır)
  const energyRelevantDevices = useMemo(
    () => devices,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deviceEnergyKey]
  );

  // Anlık toplam güç (W & kW)
  const liveTotalWatts = useMemo(() => {
    return devices.reduce((sum, dev) => {
      const jitter = jitterMap[dev.id] ?? 1;
      return sum + getDeviceEffectiveWatts(dev, jitter);
    }, 0);
  }, [devices, jitterMap]);

  const liveTotalKw = useMemo(() => Number((liveTotalWatts / 1000).toFixed(2)), [liveTotalWatts]);

  // Mevcut durum için temel + kümülatif metrikler
  const currentSnapshot = useMemo(
    () => computeSnapshotMetrics(energyRelevantDevices, unitPrice, liveAccumulatedKwh),
    [energyRelevantDevices, unitPrice, liveAccumulatedKwh]
  );

  const todayKwh = currentSnapshot.dailyKwh;
  const estimatedMonthlyKwh = currentSnapshot.monthlyKwh;
  const billBreakdown = currentSnapshot.bill;
  const estimatedMonthlyBill = billBreakdown.totalBill;

  const activeDeviceCount = useMemo(
    () => devices.filter((d) => d.isOn && !d.isHardPoweredOff).length,
    [devices]
  );

  // Tasarruf Modu Master Toggle (saf durum hesaplamalı)
  const toggleEcoMode = useCallback(() => {
    if (!ecoMode) {
      const {
        before,
        after,
        nextDevices,
        actions,
        savedMonthlyTry,
        savedMonthlyKwh,
        savedCo2Kg,
      } = calculateEcoComparison(devices, unitPrice, liveAccumulatedKwh);

      setPreEcoSnapshot(devices);
      setDevices(nextDevices);
      setActiveScene(null);
      setEcoMode(true);
      setEcoSummary({
        previousMonthlyBill: before.bill.totalBill,
        newMonthlyBill: after.bill.totalBill,
        savedMonthlyTry,
        savedMonthlyKwh,
        savedCo2Kg,
        actions,
      });

      recordImpact(
        `Tasarruf Modu açıldı (${actions.length} cihaz optimize edildi)`,
        before,
        after
      );
    } else {
      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      const restoredDevices = preEcoSnapshot ?? devices;
      const after = computeSnapshotMetrics(restoredDevices, unitPrice, liveAccumulatedKwh);

      setDevices(restoredDevices);
      setPreEcoSnapshot(null);
      setEcoMode(false);
      setEcoSummary(null);

      recordImpact('Tasarruf Modu kapatıldı (önceki durum geri yüklendi)', before, after);
    }
  }, [ecoMode, devices, preEcoSnapshot, unitPrice, liveAccumulatedKwh, recordImpact]);

  // Dinamik veriye dayalı tasarruf önerileri (yardımcı fonksiyon üzerinden)
  const recommendations = useMemo<SavingRecommendation[]>(
    () => buildRecommendations(energyRelevantDevices, unitPrice),
    [energyRelevantDevices, unitPrice]
  );

  const applyRecommendation = useCallback(
    (recId: string) => {
      const rec = recommendations.find((r) => r.id === recId);
      if (!rec || rec.isApplied) return;

      const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
      let nextDevices = devices;

      if (rec.actionType === 'set_ac_eco' && rec.deviceId) {
        nextDevices = devices.map((d) =>
          d.id === rec.deviceId
            ? { ...d, temperature: 24, isOn: true, isHardPoweredOff: false }
            : d
        );
      } else if (rec.actionType === 'power_off_idle' && rec.deviceId) {
        nextDevices = devices.map((d) =>
          d.id === rec.deviceId
            ? { ...d, isOn: false, isHardPoweredOff: true, openMinutes: 0, openSeconds: 0 }
            : d
        );
      } else if (rec.actionType === 'turn_off_lights' && rec.deviceIds) {
        nextDevices = devices.map((d) =>
          rec.deviceIds?.includes(d.id)
            ? { ...d, isOn: false, isHardPoweredOff: true, openMinutes: 0, openSeconds: 0 }
            : d
        );
      } else if (rec.actionType === 'turn_off_tv') {
        nextDevices = devices.map((d) =>
          d.id === 'dev-bedroom-tv'
            ? { ...d, isOn: false, isHardPoweredOff: true, openMinutes: 0, openSeconds: 0 }
            : d.id === 'dev-salon-tv' && !d.isOn
            ? { ...d, isHardPoweredOff: true, openMinutes: 0, openSeconds: 0 }
            : d
        );
      }

      const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);
      setDevices(nextDevices);
      setActiveScene(null);
      recordImpact(`Öneri uygulandı: ${rec.title}`, before, after);
    },
    [recommendations, devices, unitPrice, liveAccumulatedKwh, recordImpact]
  );

  const applyAllRecommendations = useCallback(() => {
    const pendingCount = recommendations.filter((r) => !r.isApplied).length;
    if (pendingCount === 0) return;

    const before = computeSnapshotMetrics(devices, unitPrice, liveAccumulatedKwh);
    const { nextDevices } = simulateEcoModeDevices(devices);
    const after = computeSnapshotMetrics(nextDevices, unitPrice, liveAccumulatedKwh);

    setDevices(nextDevices);
    setActiveScene(null);
    recordImpact(`Tüm bekleyen öneriler (${pendingCount} adet) uygulandı`, before, after);
  }, [recommendations, devices, unitPrice, liveAccumulatedKwh, recordImpact]);

  const refreshSimulation = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    setIsLoading(true);
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      setIsLoading(false);
      showToast('Veriler güncellendi', 'Tüm simüle cihaz sensörleri senkronize edildi.', 'info');
    }, 450);
  }, [showToast]);

  const resetSimulation = useCallback(() => {
    setDevices(INITIAL_DEVICES.map((d) => ({ ...d })));
    setAutomationRules(INITIAL_AUTOMATION_RULES);
    setHouseholdProfile(INITIAL_HOUSEHOLD_PROFILE);
    setActiveScene(null);
    setEcoMode(false);
    setEcoSummary(null);
    setPreEcoSnapshot(null);
    setUnitPriceState(TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
    setLiveAccumulatedKwh(0);
    setSelectedDeviceId(null);
    setLastImpact(null);
    setImpactHistory([]);
    showToast('Simülasyon sıfırlandı', 'Tüm cihazlar ve etki geçmişi başlangıç durumuna getirildi.', 'info');
  }, [showToast]);

  const value = useMemo<SmartHomeContextValue>(
    () => ({
      isAuthenticated,
      userEmail,
      login,
      logout,
      activeTab,
      setActiveTab,
      theme,
      toggleTheme,
      devices,
      selectedDeviceId,
      setSelectedDeviceId,
      toggleDevice,
      powerOffDeviceCompletely,
      reactivateDevice,
      setDeviceTemperature,
      commitTemperatureImpact,
      updateDeviceHours,
      addDevice,
      removeCustomDevice,
      toggleRoomDevices,
      activeScene,
      activateScene,
      automationRules,
      toggleAutomationRule,
      addAutomationRule,
      deleteAutomationRule,
      runAutomationRuleNow,
      ecoMode,
      ecoSummary,
      toggleEcoMode,
      unitPrice,
      setUnitPrice,
      householdProfile,
      updateHouseholdProfile,
      liveTotalWatts,
      liveTotalKw,
      todayKwh,
      estimatedMonthlyKwh,
      estimatedMonthlyBill,
      billBreakdown,
      activeDeviceCount,
      lastImpact,
      clearLastImpact,
      impactHistory,
      clearImpactHistory,
      recommendations,
      applyRecommendation,
      applyAllRecommendations,
      isLoading,
      refreshSimulation,
      resetSimulation,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      isAuthenticated,
      userEmail,
      login,
      logout,
      activeTab,
      theme,
      toggleTheme,
      devices,
      selectedDeviceId,
      toggleDevice,
      powerOffDeviceCompletely,
      reactivateDevice,
      setDeviceTemperature,
      commitTemperatureImpact,
      updateDeviceHours,
      addDevice,
      removeCustomDevice,
      toggleRoomDevices,
      activeScene,
      activateScene,
      automationRules,
      toggleAutomationRule,
      addAutomationRule,
      deleteAutomationRule,
      runAutomationRuleNow,
      ecoMode,
      ecoSummary,
      toggleEcoMode,
      unitPrice,
      setUnitPrice,
      householdProfile,
      updateHouseholdProfile,
      liveTotalWatts,
      liveTotalKw,
      todayKwh,
      estimatedMonthlyKwh,
      estimatedMonthlyBill,
      billBreakdown,
      activeDeviceCount,
      lastImpact,
      clearLastImpact,
      impactHistory,
      clearImpactHistory,
      recommendations,
      applyRecommendation,
      applyAllRecommendations,
      isLoading,
      refreshSimulation,
      resetSimulation,
      toasts,
      showToast,
      dismissToast,
    ]
  );

  return <SmartHomeContext.Provider value={value}>{children}</SmartHomeContext.Provider>;
};

export function useSmartHome(): SmartHomeContextValue {
  const ctx = useContext(SmartHomeContext);
  if (!ctx) {
    throw new Error('useSmartHome must be used within SmartHomeProvider');
  }
  return ctx;
}
