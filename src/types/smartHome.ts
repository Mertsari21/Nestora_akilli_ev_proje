export type DeviceType = 'light' | 'ac' | 'tv' | 'pc' | 'fridge' | 'plug' | 'appliance';

export type RoomName =
  | 'Salon'
  | 'Mutfak'
  | 'Yatak Odası'
  | 'Çalışma Odası'
  | 'Antre';

export type AppTab = 'dashboard' | 'energy' | 'savings' | 'profile';

export type DashboardSubView = 'cards' | 'rooms' | 'automations';

export type TimePeriod = 'daily' | 'weekly' | 'monthly';

export type ThemeMode = 'light' | 'dark';

export type SceneId = 'home' | 'away' | 'sleep' | 'vacation';

export type AutomationActionType = 'turn_on' | 'turn_off' | 'hard_off' | 'set_ac_24';

export interface Device {
  id: string;
  name: string;
  room: RoomName;
  type: DeviceType;
  /** Cihazın nominal çalışma gücü (Watt) */
  basePowerWatts: number;
  /** Açık / kapalı durumu */
  isOn: boolean;
  /** "Cihazı Tamamen Kapat" ile ana gücü kesilmiş mi? */
  isHardPoweredOff: boolean;
  /** Günlük ortalama aktif kullanım süresi (saat) */
  dailyHours: number;
  /** Cihazın kesintisiz olarak açık kaldığı süre (dakika) */
  openMinutes: number;
  /** Mevcut dakikanın içindeki gerçek zamanlı saniye sayacı (0-59) */
  openSeconds?: number;
  /** Klima hedef sıcaklığı (°C), yalnızca klima cihazları için */
  temperature?: number;
  /** Boşta / gereksiz açık bırakılmaya yatkın cihaz mı? */
  isIdleCandidate?: boolean;
  /** Kullanıcı tarafından sonradan mı eklendi? */
  isCustom?: boolean;
  /** Tasarruf Modu gerekçesi veya kısa açıklama */
  note?: string;
}

export interface NewDeviceInput {
  name: string;
  room: RoomName;
  type: DeviceType;
  basePowerWatts: number;
  dailyHours: number;
  isOn: boolean;
  temperature?: number;
}

export interface AutomationRule {
  id: string;
  name: string;
  time: string;
  daysLabel: string;
  deviceId: string;
  action: AutomationActionType;
  enabled: boolean;
}

export interface NewAutomationRuleInput {
  name: string;
  time: string;
  daysLabel: string;
  deviceId: string;
  action: AutomationActionType;
}

export interface HouseholdProfile {
  homeName: string;
  homeType: string;
  residents: number;
  monthlyBudgetTry: number;
  meterReadDay: number;
}

export interface BillBreakdown {
  monthlyKwh: number;
  tier1Kwh: number;
  tier2Kwh: number;
  tier1EnergyCost: number;
  tier2EnergyCost: number;
  distributionCost: number;
  btvCost: number;
  kdvCost: number;
  totalBill: number;
  effectiveUnitPrice: number;
}

export interface SnapshotMetrics {
  totalWatts: number;
  dailyKwh: number;
  monthlyKwh: number;
  bill: BillBreakdown;
}

export interface ImpactRecord {
  id: string;
  timestamp: string;
  actionLabel: string;
  beforeWatts: number;
  afterWatts: number;
  deltaWatts: number;
  beforeDailyKwh: number;
  afterDailyKwh: number;
  deltaDailyKwh: number;
  beforeMonthlyBill: number;
  afterMonthlyBill: number;
  deltaMonthlyBill: number;
}

export interface EcoActionDetail {
  deviceId: string;
  deviceName: string;
  reason: string;
  actionText: string;
  deltaWatts: number;
}

export interface EcoSummary {
  previousMonthlyBill: number;
  newMonthlyBill: number;
  savedMonthlyTry: number;
  savedMonthlyKwh: number;
  savedCo2Kg: number;
  actions: EcoActionDetail[];
}

export interface ConsumptionDataPoint {
  label: string;
  /** Mevcut cihaz durumuna göre hesaplanan tüketim (kWh) */
  kwh: number;
  /** Tasarruf Modu uygulandığında beklenen tüketim (kWh) */
  ecoKwh: number;
  /** Mevcut tahmini maliyet (₺) */
  cost: number;
  /** Tasarruf Modu ile tahmini maliyet (₺) */
  ecoCost: number;
}

export interface RoomConsumptionSummary {
  room: RoomName;
  deviceCount: number;
  activeCount: number;
  totalWatts: number;
  dailyKwh: number;
  monthlyKwh: number;
  monthlyCost: number;
}

export interface SavingRecommendation {
  id: string;
  title: string;
  description: string;
  deviceId?: string;
  deviceIds?: string[];
  actionLabel: string;
  actionType: 'set_ac_eco' | 'power_off_idle' | 'turn_off_lights' | 'turn_off_tv';
  estimatedMonthlyKwh: number;
  estimatedMonthlySavingsTry: number;
  isApplied: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning';
}
