import { ROOM_OPTIONS, TURKEY_TARIFF } from '../data/mockData';
import {
  BillBreakdown,
  ConsumptionDataPoint,
  Device,
  DeviceType,
  EcoActionDetail,
  RoomConsumptionSummary,
  SavingRecommendation,
  SceneId,
  SnapshotMetrics,
  TimePeriod,
} from '../types/smartHome';

/**
 * Sayının sonlu ve >= 0 olmasını garantiler (NaN, Infinity ve negatif koruması).
 */
export function sanitizeNonNegative(value: number, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, value);
}

/**
 * Türkçe sayı biçimlendirici (örn: 1.234,56).
 */
export function formatTurkishNumber(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Türkçe para biçimlendirici (örn: 1.234,56 ₺).
 */
export function formatTurkishCurrency(value: number, decimals = 2): string {
  return `${formatTurkishNumber(value, decimals)} ₺`;
}

/**
 * Cihazın kaç saattir/dakikadır/saniyedir açık olduğunu Türkçe olarak biçimlendirir.
 */
export function formatOpenDuration(
  openMinutes: number,
  isActive: boolean,
  openSeconds = 0
): string {
  if (!isActive) return 'Şu an kapalı';
  const safeMinutes = Math.floor(sanitizeNonNegative(openMinutes, 0));
  const safeSeconds = Math.floor(sanitizeNonNegative(openSeconds, 0));
  if (safeMinutes < 1) {
    if (safeSeconds > 0) return `${safeSeconds} sn'dir açık`;
    return 'Az önce açıldı';
  }
  if (safeMinutes < 60) return `${safeMinutes} dk'dır açık`;
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  if (mins === 0) return `${hours} saattir açık`;
  return `${hours} sa ${mins} dk'dır açık`;
}

/**
 * Bir cihazın o anki gerçek güç tüketimini (Watt) hesaplar.
 * - Tamamen kapalı (`isHardPoweredOff`): 0 W (bekleme yükü dahil sıfır)
 * - Kapalı (`!isOn`): TV/PC için 3 W bekleme tüketimi, diğerleri 0 W
 * - Klima (`ac`): hedef sıcaklığa göre kompresör çarpanı [0.64, 1.24]
 */
export function getDeviceEffectiveWatts(device: Device, jitterFactor = 1): number {
  if (device.isHardPoweredOff) {
    return 0;
  }
  if (!device.isOn) {
    if (device.type === 'tv' || device.type === 'pc') {
      return 3;
    }
    return 0;
  }

  let base = sanitizeNonNegative(device.basePowerWatts, 0);
  if (base === 0) return 0;

  if (
    device.type === 'ac' &&
    typeof device.temperature === 'number' &&
    Number.isFinite(device.temperature)
  ) {
    const tempDiff = device.temperature - 22;
    const tempMultiplier = Math.max(0.64, Math.min(1.24, 1 - tempDiff * 0.06));
    base = base * tempMultiplier;
  }

  const safeJitter =
    typeof jitterFactor === 'number' && Number.isFinite(jitterFactor) && jitterFactor > 0
      ? jitterFactor
      : 1;

  return Math.max(0, Math.round(base * safeJitter));
}

/**
 * Bir cihazın günlük kWh tüketimini hesaplar.
 */
export function getDeviceDailyKwh(device: Device): number {
  if (device.isHardPoweredOff) return 0;
  const safeHours = Math.min(24, sanitizeNonNegative(device.dailyHours, 0));

  if (device.isOn) {
    const activeWatts = getDeviceEffectiveWatts(device, 1);
    return Number(((activeWatts * safeHours) / 1000).toFixed(3));
  }
  if (device.type === 'tv' || device.type === 'pc') {
    return Number(((3 * (24 - safeHours)) / 1000).toFixed(3));
  }
  return 0;
}

/**
 * Tek bir cihaz için aylık tahmini maliyeti (₺) hesaplar.
 */
export function getDeviceMonthlyCost(
  device: Device,
  effectiveUnitPrice: number
): number {
  const safeRate = sanitizeNonNegative(effectiveUnitPrice, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
  const dailyKwh = getDeviceDailyKwh(device);
  return Number((dailyKwh * 30 * safeRate).toFixed(1));
}

/**
 * Klima sıcaklık sürgüsü için baz sıcaklığa göre canlı aylık maliyet ve farkını hesaplar.
 */
export function getAcTemperatureComparison(
  device: Device,
  baselineTemperature: number,
  effectiveUnitPrice: number
): { monthlyCost: number; deltaMonthlyCost: number } {
  const safeRate = sanitizeNonNegative(effectiveUnitPrice, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
  const currentDailyKwh = getDeviceDailyKwh(device);
  const monthlyCost = Number((currentDailyKwh * 30 * safeRate).toFixed(1));

  if (device.type !== 'ac') {
    return { monthlyCost, deltaMonthlyCost: 0 };
  }

  const baselineDailyKwh = getDeviceDailyKwh({
    ...device,
    temperature: baselineTemperature,
  });
  const baselineMonthlyCost = Number((baselineDailyKwh * 30 * safeRate).toFixed(1));
  const deltaMonthlyCost = Number((monthlyCost - baselineMonthlyCost).toFixed(1));

  return { monthlyCost, deltaMonthlyCost };
}

/**
 * Türkiye mesken kademeli elektrik tarifesine göre aylık fatura kalemlerini hesaplar.
 */
export function calculateTieredBill(
  monthlyKwh: number,
  unitPriceSetting = TURKEY_TARIFF.DEFAULT_UNIT_PRICE
): BillBreakdown {
  const safeKwh = sanitizeNonNegative(monthlyKwh, 0);
  const safeUnitPrice =
    typeof unitPriceSetting === 'number' && Number.isFinite(unitPriceSetting) && unitPriceSetting > 0
      ? Math.max(0.5, Math.min(10, unitPriceSetting))
      : TURKEY_TARIFF.DEFAULT_UNIT_PRICE;

  const scaleFactor = safeUnitPrice / TURKEY_TARIFF.DEFAULT_UNIT_PRICE;

  const tier1Kwh = Math.min(safeKwh, TURKEY_TARIFF.TIER_1_LIMIT_KWH);
  const tier2Kwh = Math.max(0, safeKwh - TURKEY_TARIFF.TIER_1_LIMIT_KWH);

  const tier1Rate = TURKEY_TARIFF.BASE_TIER_1_ENERGY_RATE * scaleFactor;
  const tier2Rate = TURKEY_TARIFF.BASE_TIER_2_ENERGY_RATE * scaleFactor;
  const distRate = TURKEY_TARIFF.BASE_DISTRIBUTION_RATE * scaleFactor;

  const tier1EnergyCost = Number((tier1Kwh * tier1Rate).toFixed(2));
  const tier2EnergyCost = Number((tier2Kwh * tier2Rate).toFixed(2));
  const totalEnergyCost = tier1EnergyCost + tier2EnergyCost;
  const distributionCost = Number((safeKwh * distRate).toFixed(2));

  const btvCost = Number((totalEnergyCost * TURKEY_TARIFF.BTV_RATE).toFixed(2));
  const taxBase = totalEnergyCost + distributionCost + btvCost;
  const kdvCost = Number((taxBase * TURKEY_TARIFF.KDV_RATE).toFixed(2));
  const totalBill = Number((taxBase + kdvCost).toFixed(2));

  const effectiveUnitPrice =
    safeKwh > 0 ? Number((totalBill / safeKwh).toFixed(2)) : Number(safeUnitPrice.toFixed(2));

  return {
    monthlyKwh: Number(safeKwh.toFixed(1)),
    tier1Kwh: Number(tier1Kwh.toFixed(1)),
    tier2Kwh: Number(tier2Kwh.toFixed(1)),
    tier1EnergyCost,
    tier2EnergyCost,
    distributionCost,
    btvCost,
    kdvCost,
    totalBill,
    effectiveUnitPrice,
  };
}

/**
 * Verilen cihaz listesi için anlık güç, günlük kWh, aylık kWh ve fatura dökümü döndürür.
 */
export function computeSnapshotMetrics(
  devices: Device[],
  unitPriceSetting: number,
  extraAccumulatedKwh = 0
): SnapshotMetrics {
  const safeExtra = sanitizeNonNegative(extraAccumulatedKwh, 0);
  const totalWatts = devices.reduce(
    (sum, dev) => sum + getDeviceEffectiveWatts(dev, 1),
    0
  );
  const baseDailyKwh = devices.reduce((sum, dev) => sum + getDeviceDailyKwh(dev), 0);
  const dailyKwh = Number((baseDailyKwh + safeExtra).toFixed(2));
  const monthlyKwh = Number((dailyKwh * 30).toFixed(1));
  const bill = calculateTieredBill(monthlyKwh, unitPriceSetting);

  return {
    totalWatts,
    dailyKwh,
    monthlyKwh,
    bill,
  };
}

/**
 * Tasarruf Modu politikasını verilen cihaz listesine saf (immutable) olarak uygular.
 */
export function simulateEcoModeDevices(devices: Device[]): {
  nextDevices: Device[];
  actions: EcoActionDetail[];
} {
  const actions: EcoActionDetail[] = [];

  const nextDevices = devices.map((device) => {
    const beforeWatts = getDeviceEffectiveWatts(device, 1);

    if (device.isIdleCandidate && (device.isOn || !device.isHardPoweredOff)) {
      const reason =
        device.note || `${device.dailyHours.toFixed(1)} saattir gereksiz kullanımda`;
      actions.push({
        deviceId: device.id,
        deviceName: device.name,
        reason,
        actionText: 'Tamamen kapatıldı',
        deltaWatts: -beforeWatts,
      });
      return {
        ...device,
        isOn: false,
        isHardPoweredOff: true,
        openMinutes: 0,
        openSeconds: 0,
      };
    }

    if (device.type === 'ac' && device.isOn && (device.temperature ?? 22) < 24) {
      const prevTemp = device.temperature ?? 22;
      const updated = { ...device, temperature: 24 };
      const afterWatts = getDeviceEffectiveWatts(updated, 1);
      actions.push({
        deviceId: device.id,
        deviceName: device.name,
        reason: `Düşük sıcaklık (${prevTemp}°C) kompresör yükünü artırıyor`,
        actionText: `${prevTemp}°C → 24°C konfor ayarına alındı`,
        deltaWatts: afterWatts - beforeWatts,
      });
      return updated;
    }

    return device;
  });

  return { nextDevices, actions };
}

/**
 * Tasarruf Modu öncesi/sonrası karşılaştırmasını ve CO₂/kWh/₺ kazancını tek yerden hesaplar.
 */
export function calculateEcoComparison(
  devices: Device[],
  unitPriceSetting: number,
  extraAccumulatedKwh = 0
) {
  const before = computeSnapshotMetrics(devices, unitPriceSetting, extraAccumulatedKwh);
  const { nextDevices, actions } = simulateEcoModeDevices(devices);
  const after = computeSnapshotMetrics(nextDevices, unitPriceSetting, extraAccumulatedKwh);

  const savedMonthlyTry = Number(
    Math.max(0, before.bill.totalBill - after.bill.totalBill).toFixed(2)
  );
  const savedMonthlyKwh = Number(
    Math.max(0, before.monthlyKwh - after.monthlyKwh).toFixed(1)
  );
  const savedCo2Kg = Number((savedMonthlyKwh * TURKEY_TARIFF.CO2_KG_PER_KWH).toFixed(1));

  return {
    before,
    after,
    nextDevices,
    actions,
    savedMonthlyTry,
    savedMonthlyKwh,
    savedCo2Kg,
  };
}

/**
 * Aylık ve yıllık karbon ayak izi ile olgun ağaç eşdeğerini hesaplar.
 */
export function calculateCarbonFootprint(monthlyKwh: number): {
  monthlyCo2Kg: number;
  annualCo2Kg: number;
  treesEquivalent: number;
} {
  const safeKwh = sanitizeNonNegative(monthlyKwh, 0);
  const monthlyCo2Kg = Number((safeKwh * TURKEY_TARIFF.CO2_KG_PER_KWH).toFixed(1));
  const annualCo2Kg = Math.round(monthlyCo2Kg * 12);
  const treesEquivalent =
    monthlyCo2Kg <= 0
      ? 0
      : Math.max(1, Math.round(monthlyCo2Kg / TURKEY_TARIFF.TREE_MONTHLY_CO2_KG));

  return {
    monthlyCo2Kg,
    annualCo2Kg,
    treesEquivalent,
  };
}

/**
 * Aylık bütçe hedefi doluluk yüzdesi ve kalan/aşım tutarını hesaplar.
 */
export function calculateBudgetStatus(
  totalBill: number,
  monthlyBudgetTry: number
): {
  target: number;
  ratio: number;
  diff: number;
  isOverBudget: boolean;
} {
  const safeBill = sanitizeNonNegative(totalBill, 0);
  const target = Math.max(100, sanitizeNonNegative(monthlyBudgetTry, 950));
  const ratio = Math.min(100, Math.round((safeBill / target) * 100));
  const diff = Number((target - safeBill).toFixed(0));
  return {
    target,
    ratio,
    diff,
    isOverBudget: diff < 0,
  };
}

/**
 * Seçilen akıllı senaryoyu cihaz listesine uygular.
 */
export function applySceneToDevices(devices: Device[], sceneId: SceneId): Device[] {
  return devices.map((dev) => {
    const wasActive = dev.isOn && !dev.isHardPoweredOff;
    if (dev.type === 'fridge') {
      return { ...dev, isOn: true, isHardPoweredOff: false };
    }

    if (sceneId === 'home') {
      if (
        dev.id === 'dev-salon-light' ||
        dev.id === 'dev-salon-tv' ||
        dev.id === 'dev-kitchen-light'
      ) {
        return {
          ...dev,
          isOn: true,
          isHardPoweredOff: false,
          openMinutes: wasActive ? dev.openMinutes : 0,
          openSeconds: wasActive ? (dev.openSeconds ?? 0) : 0,
        };
      }
      if (dev.id === 'dev-salon-ac') {
        return {
          ...dev,
          isOn: true,
          isHardPoweredOff: false,
          temperature: 22,
          openMinutes: wasActive ? dev.openMinutes : 0,
          openSeconds: wasActive ? (dev.openSeconds ?? 0) : 0,
        };
      }
      return dev;
    }

    if (sceneId === 'away') {
      return {
        ...dev,
        isOn: false,
        isHardPoweredOff: false,
        openMinutes: 0,
        openSeconds: 0,
      };
    }

    if (sceneId === 'sleep') {
      if (dev.id === 'dev-bedroom-ac') {
        return {
          ...dev,
          isOn: true,
          isHardPoweredOff: false,
          temperature: 23,
          openMinutes: wasActive ? dev.openMinutes : 0,
          openSeconds: wasActive ? (dev.openSeconds ?? 0) : 0,
        };
      }
      return {
        ...dev,
        isOn: false,
        isHardPoweredOff: true,
        openMinutes: 0,
        openSeconds: 0,
      };
    }

    return {
      ...dev,
      isOn: false,
      isHardPoweredOff: true,
      openMinutes: 0,
      openSeconds: 0,
    };
  });
}

const HOURLY_SLOTS = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];

const TYPE_HOURLY_WEIGHTS: Record<DeviceType, number[]> = {
  light: [0.04, 0.02, 0.08, 0.06, 0.05, 0.08, 0.34, 0.33],
  ac: [0.06, 0.04, 0.04, 0.12, 0.2, 0.24, 0.18, 0.12],
  tv: [0.05, 0.01, 0.03, 0.06, 0.1, 0.12, 0.28, 0.35],
  pc: [0.03, 0.01, 0.04, 0.22, 0.24, 0.24, 0.14, 0.08],
  fridge: [0.11, 0.1, 0.11, 0.13, 0.14, 0.15, 0.14, 0.12],
  plug: [0.02, 0.02, 0.36, 0.22, 0.14, 0.12, 0.08, 0.04],
  appliance: [0.03, 0.02, 0.08, 0.18, 0.2, 0.2, 0.18, 0.11],
};

const WEEKLY_SLOTS = [
  { label: 'Pzt', factor: 0.94, weekendBoost: 0.9 },
  { label: 'Sal', factor: 0.92, weekendBoost: 0.92 },
  { label: 'Çar', factor: 0.98, weekendBoost: 0.95 },
  { label: 'Per', factor: 1.0, weekendBoost: 0.98 },
  { label: 'Cum', factor: 1.06, weekendBoost: 1.04 },
  { label: 'Cmt', factor: 1.14, weekendBoost: 1.26 },
  { label: 'Paz', factor: 1.12, weekendBoost: 1.24 },
];

const MONTHLY_SLOTS = [
  { label: '1. Hafta', factor: 0.97 },
  { label: '2. Hafta', factor: 1.03 },
  { label: '3. Hafta', factor: 1.01 },
  { label: '4. Hafta', factor: 0.99 },
];

/**
 * Tek bir cihaz için 24 saatlik simüle kWh profilini döndürür.
 */
export function getDeviceHourlySeries(device: Device): Array<{ label: string; kwh: number }> {
  const dailyKwh = getDeviceDailyKwh(device);
  const weights = TYPE_HOURLY_WEIGHTS[device.type] ?? TYPE_HOURLY_WEIGHTS.appliance;
  return HOURLY_SLOTS.map((label, idx) => ({
    label,
    kwh: Number((dailyKwh * weights[idx]).toFixed(3)),
  }));
}

/**
 * Grafikler için seçilen zaman dilimine göre (Günlük/Haftalık/Aylık)
 * mevcut cihaz durumlarından "Şu An" ve "Tasarruf Modu ile" serilerini hesaplar.
 */
export function buildTimeSeriesFromDevices(
  devices: Device[],
  period: TimePeriod,
  unitPriceSetting: number
): ConsumptionDataPoint[] {
  const safeRate = sanitizeNonNegative(unitPriceSetting, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
  const { nextDevices: ecoDevices } = simulateEcoModeDevices(devices);

  if (period === 'daily') {
    return HOURLY_SLOTS.map((label, slotIdx) => {
      let slotKwh = 0;
      let slotEcoKwh = 0;

      for (const dev of devices) {
        const w = TYPE_HOURLY_WEIGHTS[dev.type]?.[slotIdx] ?? 0.125;
        slotKwh += getDeviceDailyKwh(dev) * w;
      }
      for (const ecoDev of ecoDevices) {
        const w = TYPE_HOURLY_WEIGHTS[ecoDev.type]?.[slotIdx] ?? 0.125;
        slotEcoKwh += getDeviceDailyKwh(ecoDev) * w;
      }

      const kwh = Number(slotKwh.toFixed(2));
      const ecoKwh = Number(slotEcoKwh.toFixed(2));
      return {
        label,
        kwh,
        ecoKwh,
        cost: Number((kwh * safeRate).toFixed(2)),
        ecoCost: Number((ecoKwh * safeRate).toFixed(2)),
      };
    });
  }

  if (period === 'weekly') {
    return WEEKLY_SLOTS.map((day) => {
      let dayKwh = 0;
      let dayEcoKwh = 0;

      for (const dev of devices) {
        const mul = dev.type === 'tv' || dev.type === 'ac' ? day.weekendBoost : day.factor;
        dayKwh += getDeviceDailyKwh(dev) * mul;
      }
      for (const ecoDev of ecoDevices) {
        const mul =
          ecoDev.type === 'tv' || ecoDev.type === 'ac' ? day.weekendBoost : day.factor;
        dayEcoKwh += getDeviceDailyKwh(ecoDev) * mul;
      }

      const kwh = Number(dayKwh.toFixed(2));
      const ecoKwh = Number(dayEcoKwh.toFixed(2));
      return {
        label: day.label,
        kwh,
        ecoKwh,
        cost: Number((kwh * safeRate).toFixed(2)),
        ecoCost: Number((ecoKwh * safeRate).toFixed(2)),
      };
    });
  }

  const baseDailyKwh = devices.reduce((s, d) => s + getDeviceDailyKwh(d), 0);
  const baseEcoDailyKwh = ecoDevices.reduce((s, d) => s + getDeviceDailyKwh(d), 0);

  return MONTHLY_SLOTS.map((week) => {
    const kwh = Number((baseDailyKwh * 7.5 * week.factor).toFixed(1));
    const ecoKwh = Number((baseEcoDailyKwh * 7.5 * week.factor).toFixed(1));
    return {
      label: week.label,
      kwh,
      ecoKwh,
      cost: Number((calculateTieredBill(kwh * 4, safeRate).totalBill / 4).toFixed(1)),
      ecoCost: Number((calculateTieredBill(ecoKwh * 4, safeRate).totalBill / 4).toFixed(1)),
    };
  });
}

/**
 * Cihaz bazlı güç, günlük/aylık kWh ve maliyet dağılımını oluşturur.
 */
export function buildDeviceDistribution(
  devices: Device[],
  effectiveUnitPrice: number
) {
  const safeRate = sanitizeNonNegative(effectiveUnitPrice, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
  return devices
    .map((d) => {
      const dailyKwh = getDeviceDailyKwh(d);
      const monthlyKwh = Number((dailyKwh * 30).toFixed(1));
      return {
        id: d.id,
        name: d.name,
        room: d.room,
        watts: getDeviceEffectiveWatts(d, 1),
        dailyKwh,
        monthlyKwh,
        monthlyCost: Number((monthlyKwh * safeRate).toFixed(1)),
      };
    })
    .filter((r) => r.dailyKwh > 0)
    .sort((a, b) => b.dailyKwh - a.dailyKwh);
}

/**
 * Oda bazlı güç, günlük/aylık kWh ve maliyet özeti oluşturur.
 */
export function buildRoomBreakdown(
  devices: Device[],
  effectiveUnitPrice: number
): RoomConsumptionSummary[] {
  const safeRate = sanitizeNonNegative(effectiveUnitPrice, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
  return ROOM_OPTIONS.map((room) => {
    const roomDevices = devices.filter((d) => d.room === room);
    const activeCount = roomDevices.filter((d) => d.isOn && !d.isHardPoweredOff).length;
    const totalWatts = roomDevices.reduce((s, d) => s + getDeviceEffectiveWatts(d, 1), 0);
    const dailyKwh = Number(
      roomDevices.reduce((s, d) => s + getDeviceDailyKwh(d), 0).toFixed(2)
    );
    const monthlyKwh = Number((dailyKwh * 30).toFixed(1));
    const monthlyCost = Number((monthlyKwh * safeRate).toFixed(1));

    return {
      room,
      deviceCount: roomDevices.length,
      activeCount,
      totalWatts,
      dailyKwh,
      monthlyKwh,
      monthlyCost,
    };
  });
}

/**
 * Mevcut cihaz durumlarına göre dinamik tasarruf önerileri listesi üretir.
 */
export function buildRecommendations(
  devices: Device[],
  unitPrice: number
): SavingRecommendation[] {
  const safePrice = sanitizeNonNegative(unitPrice, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
  const salonAc = devices.find((d) => d.id === 'dev-salon-ac');
  const studyLaptop = devices.find((d) => d.id === 'dev-study-laptop');
  const hallLight = devices.find((d) => d.id === 'dev-hall-light');
  const kitchenLight = devices.find((d) => d.id === 'dev-kitchen-light');
  const bedroomTv = devices.find((d) => d.id === 'dev-bedroom-tv');
  const salonTv = devices.find((d) => d.id === 'dev-salon-tv');

  const currentBill = computeSnapshotMetrics(devices, safePrice).bill.totalBill;

  const acTemp = salonAc?.temperature ?? 24;
  const acNeedsOptimization = Boolean(salonAc && salonAc.isOn && acTemp < 24);
  const acAfterDevices = devices.map((d) =>
    d.id === 'dev-salon-ac' ? { ...d, temperature: 24 } : d
  );
  const acAfterSnap = computeSnapshotMetrics(acAfterDevices, safePrice);
  const acMonthlyKwh = acNeedsOptimization
    ? Number(
        Math.max(
          5,
          (getDeviceDailyKwh(salonAc!) -
            getDeviceDailyKwh({ ...salonAc!, temperature: 24 })) *
            30
        ).toFixed(1)
      )
    : 38.9;
  const acSavingsTry = acNeedsOptimization
    ? Math.max(10, Math.round(currentBill - acAfterSnap.bill.totalBill))
    : Math.round(38.9 * safePrice);

  const laptopNeedsOff = Boolean(
    studyLaptop && (studyLaptop.isOn || !studyLaptop.isHardPoweredOff)
  );
  const laptopAfterDevices = devices.map((d) =>
    d.id === 'dev-study-laptop' ? { ...d, isOn: false, isHardPoweredOff: true } : d
  );
  const laptopAfterSnap = computeSnapshotMetrics(laptopAfterDevices, safePrice);
  const laptopMonthlyKwh = studyLaptop
    ? Number(Math.max(4, getDeviceDailyKwh(studyLaptop) * 30).toFixed(1))
    : 13.1;
  const laptopSavingsTry = laptopNeedsOff
    ? Math.max(5, Math.round(currentBill - laptopAfterSnap.bill.totalBill))
    : Math.round(13.1 * safePrice);

  const lightsOn = [hallLight, kitchenLight].filter((d) => d && d.isOn) as Device[];
  const lightsAfterDevices = devices.map((d) =>
    d.id === 'dev-hall-light' || d.id === 'dev-kitchen-light'
      ? { ...d, isOn: false, isHardPoweredOff: true }
      : d
  );
  const lightsAfterSnap = computeSnapshotMetrics(lightsAfterDevices, safePrice);
  const lightsMonthlyKwh =
    lightsOn.length > 0
      ? Number(lightsOn.reduce((s, d) => s + getDeviceDailyKwh(d) * 30, 0).toFixed(1))
      : 3.9;
  const lightsSavingsTry =
    lightsOn.length > 0
      ? Math.max(4, Math.round(currentBill - lightsAfterSnap.bill.totalBill))
      : Math.round(3.9 * safePrice);

  const tvIdle = Boolean(
    (bedroomTv && (bedroomTv.isOn || !bedroomTv.isHardPoweredOff)) ||
      (salonTv && !salonTv.isOn && !salonTv.isHardPoweredOff)
  );
  const tvAfterDevices = devices.map((d) =>
    d.id === 'dev-bedroom-tv'
      ? { ...d, isOn: false, isHardPoweredOff: true }
      : d.id === 'dev-salon-tv' && !d.isOn
      ? { ...d, isHardPoweredOff: true }
      : d
  );
  const tvAfterSnap = computeSnapshotMetrics(tvAfterDevices, safePrice);
  const tvMonthlyKwh = bedroomTv
    ? Number(Math.max(3, getDeviceDailyKwh(bedroomTv) * 30).toFixed(1))
    : 7.1;
  const tvSavingsTry = tvIdle
    ? Math.max(5, Math.round(currentBill - tvAfterSnap.bill.totalBill))
    : Math.round(7.1 * safePrice);

  return [
    {
      id: 'rec-ac-24',
      title: "Klima 24°C'de çalışırsa aylık ~%18 tasarruf",
      description:
        'Salon Inverter Klima şu an düşük sıcaklıkta yüksek kompresör yüküyle çalışıyor. 24°C ayarı konforu korurken pik yükü azaltır.',
      deviceId: 'dev-salon-ac',
      actionLabel: acNeedsOptimization ? "24°C'ye Ayarla" : 'Uygulandı',
      actionType: 'set_ac_eco',
      estimatedMonthlyKwh: acMonthlyKwh,
      estimatedMonthlySavingsTry: acSavingsTry,
      isApplied: !acNeedsOptimization,
    },
    {
      id: 'rec-idle-pc',
      title: 'Boşta kalan dizüstü bilgisayarı tamamen kapat',
      description:
        'Çalışma Odası Dizüstü PC 45 dakikadır etkileşimsiz durumda. Ana güçten kapatmak aktif ve bekleme tüketimini sıfırlar.',
      deviceId: 'dev-study-laptop',
      actionLabel: laptopNeedsOff ? 'Cihazı Tamamen Kapat' : 'Uygulandı',
      actionType: 'power_off_idle',
      estimatedMonthlyKwh: laptopMonthlyKwh,
      estimatedMonthlySavingsTry: laptopSavingsTry,
      isApplied: !laptopNeedsOff,
    },
    {
      id: 'rec-unused-lights',
      title: 'Işıkları kullanılmayan odalarda kapat',
      description:
        'Antre koridor ve mutfak tezgah LED aydınlatmaları boş alanlarda açık görünüyor. Kapatarak gereksiz aydınlatma giderini azaltın.',
      deviceIds: ['dev-hall-light', 'dev-kitchen-light'],
      actionLabel: lightsOn.length > 0 ? 'Boş Oda Işıklarını Kapat' : 'Uygulandı',
      actionType: 'turn_off_lights',
      estimatedMonthlyKwh: lightsMonthlyKwh,
      estimatedMonthlySavingsTry: lightsSavingsTry,
      isApplied: lightsOn.length === 0,
    },
    {
      id: 'rec-standby-tv',
      title: 'Boş odadaki TV ve bekleme yükünü kes',
      description:
        'Yatak Odası LED TV açık ve beklemedeki TV ünitesi güç çekmeye devam ediyor. Tam kapatma ile sıfır tüketim sağlayın.',
      deviceIds: ['dev-bedroom-tv'],
      actionLabel: tvIdle ? 'TV Gücünü Kes' : 'Uygulandı',
      actionType: 'turn_off_tv',
      estimatedMonthlyKwh: tvMonthlyKwh,
      estimatedMonthlySavingsTry: tvSavingsTry,
      isApplied: !tvIdle,
    },
  ];
}
