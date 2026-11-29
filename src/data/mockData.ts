import {
  AutomationActionType,
  AutomationRule,
  Device,
  DeviceType,
  HouseholdProfile,
  RoomName,
  SceneId,
} from '../types/smartHome';

/** Odalar listesi (filtreleme ve cihaz ekleme için) */
export const ROOM_FILTERS: Array<'Tümü' | RoomName> = [
  'Tümü',
  'Salon',
  'Mutfak',
  'Yatak Odası',
  'Çalışma Odası',
  'Antre',
];

export const ROOM_OPTIONS: RoomName[] = [
  'Salon',
  'Mutfak',
  'Yatak Odası',
  'Çalışma Odası',
  'Antre',
];

/** Cihaz tipine göre Türkçe etiketler */
export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  light: 'Aydınlatma (LED)',
  ac: 'İklimlendirme (Klima)',
  tv: 'Televizyon',
  pc: 'Laptop / Bilgisayar',
  fridge: 'Buzdolabı',
  plug: 'Akıllı Priz',
  appliance: 'Beyaz Eşya',
};

/** Yeni cihaz eklerken türe göre gerçekçi varsayılan Watt ve günlük saat değerleri */
export const DEFAULT_SPECS_BY_TYPE: Record<
  DeviceType,
  { watts: number; dailyHours: number }
> = {
  light: { watts: 12, dailyHours: 5.0 },
  ac: { watts: 1200, dailyHours: 5.0 },
  tv: { watts: 130, dailyHours: 4.0 },
  pc: { watts: 55, dailyHours: 6.5 },
  fridge: { watts: 130, dailyHours: 9.0 },
  plug: { watts: 1000, dailyHours: 0.8 },
  appliance: { watts: 850, dailyHours: 1.5 },
};

/** Otomasyon aksiyon etiketleri */
export const AUTOMATION_ACTION_LABELS: Record<AutomationActionType, string> = {
  turn_on: 'Cihazı Aç',
  turn_off: 'Cihazı Kapat',
  hard_off: 'Tamamen Kapat (0 W)',
  set_ac_24: "24°C'ye Ayarla",
};

/** Akıllı Senaryo Tanımları */
export const SMART_SCENES: Array<{
  id: SceneId;
  label: string;
  description: string;
}> = [
  {
    id: 'home',
    label: 'Evdeyim',
    description: 'Salon ve mutfak konfor cihazları aktif',
  },
  {
    id: 'away',
    label: 'Evden Çıktım',
    description: 'Buzdolabı hariç aydınlatma ve eğlence kapalı',
  },
  {
    id: 'sleep',
    label: 'Uyku Modu',
    description: 'Yatak odası klima 23°C, ortak alanlar kapalı',
  },
  {
    id: 'vacation',
    label: 'Tatil Modu',
    description: 'Buzdolabı hariç tüm güç hatları 0 W kesik',
  },
];

/** Başlangıç Zamanlama Kuralları */
export const INITIAL_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: 'rule-morning-coffee',
    name: 'Sabah Kahve Hazırlığı',
    time: '07:30',
    daysLabel: 'Hafta içi',
    deviceId: 'dev-kitchen-plug',
    action: 'turn_on',
    enabled: true,
  },
  {
    id: 'rule-workday-eco',
    name: 'Öğle Klima Konfor Dengesi',
    time: '13:00',
    daysLabel: 'Her gün',
    deviceId: 'dev-salon-ac',
    action: 'set_ac_24',
    enabled: true,
  },
  {
    id: 'rule-night-hall',
    name: 'Gece Koridor Işığı Kapatma',
    time: '23:30',
    daysLabel: 'Her gün',
    deviceId: 'dev-hall-light',
    action: 'hard_off',
    enabled: true,
  },
  {
    id: 'rule-night-pc',
    name: 'Gece Çalışma PC Güç Kesme',
    time: '00:00',
    daysLabel: 'Her gün',
    deviceId: 'dev-study-laptop',
    action: 'hard_off',
    enabled: false,
  },
];

/** Başlangıç Ev Profili */
export const INITIAL_HOUSEHOLD_PROFILE: HouseholdProfile = {
  homeName: 'Yılmaz Ailesi Evi',
  homeType: '3+1 Daire (125 m²)',
  residents: 3,
  monthlyBudgetTry: 950,
  meterReadDay: 15,
};

/**
 * Türkiye Mesken Elektrik Tarifesi Sabitleri (Simülasyon Baz Değerleri)
 * Güncel tarife için EPDK veya dağıtım şirketinizin resmi internet sitesine bakınız.
 */
export const TURKEY_TARIFF = {
  /** 1. Kademe aylık mesken limiti (240 kWh/ay = günde 8 kWh) */
  TIER_1_LIMIT_KWH: 240,
  /** Referans 1. Kademe tüm vergiler dahil ortalama birim fiyat (₺/kWh) */
  DEFAULT_UNIT_PRICE: 2.5,
  /** Baz 1. Kademe aktif enerji bedeli (₺/kWh) */
  BASE_TIER_1_ENERGY_RATE: 1.24,
  /** Baz 2. Kademe (240 kWh üstü) aktif enerji bedeli (₺/kWh) */
  BASE_TIER_2_ENERGY_RATE: 2.08,
  /** Baz dağıtım bedeli (₺/kWh) */
  BASE_DISTRIBUTION_RATE: 0.62,
  /** Elektrik ve Havagazı Tüketim Vergisi (BTV) oranı */
  BTV_RATE: 0.05,
  /** Katma Değer Vergisi (KDV) oranı */
  KDV_RATE: 0.1,
  /** Türkiye elektrik şebekesi ortalama emisyon faktörü (kg CO2 / kWh) */
  CO2_KG_PER_KWH: 0.43,
  /** Bir olgun ağacın yıllık ortalama CO2 tutumu (~21 kg/yıl = ~1.75 kg/ay) */
  TREE_MONTHLY_CO2_KG: 1.75,
};

/** Başlangıç akıllı ev cihazları (Gerçekçi Watt değerleriyle 10 cihaz, 5 oda) */
export const INITIAL_DEVICES: Device[] = [
  {
    id: 'dev-salon-light',
    name: 'Salon LED Aydınlatma',
    room: 'Salon',
    type: 'light',
    basePowerWatts: 15,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 5.5,
    openMinutes: 135,
    note: 'Yüksek verimli dimlenebilir LED ampul',
  },
  {
    id: 'dev-salon-ac',
    name: 'Salon Inverter Klima',
    room: 'Salon',
    type: 'ac',
    basePowerWatts: 1350,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 6.0,
    openMinutes: 210,
    temperature: 21,
    note: '24°C konfor modunda kompresör yükü ~%18 azalır',
  },
  {
    id: 'dev-salon-tv',
    name: 'Salon 4K OLED TV',
    room: 'Salon',
    type: 'tv',
    basePowerWatts: 145,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 4.5,
    openMinutes: 95,
    note: 'Bekleme modunda 3W çekmeye devam eder',
  },
  {
    id: 'dev-study-laptop',
    name: 'Çalışma Odası Dizüstü PC',
    room: 'Çalışma Odası',
    type: 'pc',
    basePowerWatts: 58,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 7.5,
    openMinutes: 280,
    isIdleCandidate: true,
    note: '45 dakikadır kullanıcı etkileşimi yok',
  },
  {
    id: 'dev-kitchen-fridge',
    name: 'Mutfak No-Frost Buzdolabı',
    room: 'Mutfak',
    type: 'fridge',
    basePowerWatts: 130,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 9.0,
    openMinutes: 540,
    note: 'Döngüsel kompresör çalışması (günde ~9 saat aktif yük)',
  },
  {
    id: 'dev-kitchen-light',
    name: 'Mutfak Tezgah LED',
    room: 'Mutfak',
    type: 'light',
    basePowerWatts: 12,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 4.5,
    openMinutes: 110,
    isIdleCandidate: true,
    note: 'Gündüz doğal ışık varken açık kalmış',
  },
  {
    id: 'dev-kitchen-plug',
    name: 'Mutfak Kahve & Su Isıtıcı',
    room: 'Mutfak',
    type: 'plug',
    basePowerWatts: 1100,
    isOn: false,
    isHardPoweredOff: false,
    dailyHours: 0.5,
    openMinutes: 0,
    note: 'Sabah kahve zamanlayıcısı hazır',
  },
  {
    id: 'dev-bedroom-ac',
    name: 'Yatak Odası Inverter Klima',
    room: 'Yatak Odası',
    type: 'ac',
    basePowerWatts: 980,
    isOn: false,
    isHardPoweredOff: false,
    dailyHours: 3.5,
    openMinutes: 0,
    temperature: 23,
    note: 'Uyku zamanlayıcısı tanımlı',
  },
  {
    id: 'dev-hall-light',
    name: 'Antre Koridor LED Ampul',
    room: 'Antre',
    type: 'light',
    basePowerWatts: 9,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 8.5,
    openMinutes: 510,
    isIdleCandidate: true,
    note: '8.5 saattir açık, hareket algılanmadı',
  },
  {
    id: 'dev-bedroom-tv',
    name: 'Yatak Odası LED TV',
    room: 'Yatak Odası',
    type: 'tv',
    basePowerWatts: 95,
    isOn: true,
    isHardPoweredOff: false,
    dailyHours: 2.5,
    openMinutes: 75,
    isIdleCandidate: true,
    note: 'Oda şu an boş görünüyor',
  },
];

