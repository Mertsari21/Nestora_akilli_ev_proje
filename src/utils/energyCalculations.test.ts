import { describe, expect, it } from 'vitest';
import { INITIAL_DEVICES, TURKEY_TARIFF } from '../data/mockData';
import { Device } from '../types/smartHome';
import {
  calculateCarbonFootprint,
  calculateEcoComparison,
  calculateTieredBill,
  computeSnapshotMetrics,
  formatOpenDuration,
  formatTurkishCurrency,
  formatTurkishNumber,
  getAcTemperatureComparison,
  getDeviceDailyKwh,
  getDeviceEffectiveWatts,
} from './energyCalculations';

const makeDevice = (overrides: Partial<Device> = {}): Device => ({
  id: 'test-dev',
  name: 'Test Cihazı',
  room: 'Salon',
  type: 'light',
  basePowerWatts: 100,
  isOn: true,
  isHardPoweredOff: false,
  dailyHours: 5,
  openMinutes: 30,
  ...overrides,
});

describe('energyCalculations', () => {
  it('calculates effective watts for active, standby, and hard powered-off devices', () => {
    const tvActive = makeDevice({ type: 'tv', basePowerWatts: 150, isOn: true });
    const tvStandby = makeDevice({ type: 'tv', basePowerWatts: 150, isOn: false });
    const tvHardOff = makeDevice({
      type: 'tv',
      basePowerWatts: 150,
      isOn: false,
      isHardPoweredOff: true,
    });
    const lightOff = makeDevice({ type: 'light', basePowerWatts: 15, isOn: false });

    expect(getDeviceEffectiveWatts(tvActive)).toBe(150);
    expect(getDeviceEffectiveWatts(tvStandby)).toBe(3);
    expect(getDeviceEffectiveWatts(tvHardOff)).toBe(0);
    expect(getDeviceEffectiveWatts(lightOff)).toBe(0);
  });

  it('adjusts AC compressor power cleanly by target temperature', () => {
    const ac21 = makeDevice({
      type: 'ac',
      basePowerWatts: 1350,
      temperature: 21,
      dailyHours: 6,
    });
    const ac24 = makeDevice({
      type: 'ac',
      basePowerWatts: 1350,
      temperature: 24,
      dailyHours: 6,
    });

    const watts21 = getDeviceEffectiveWatts(ac21);
    const watts24 = getDeviceEffectiveWatts(ac24);
    expect(watts21).toBeGreaterThan(1350);
    expect(watts24).toBeLessThan(1350);

    const comparison = getAcTemperatureComparison(ac24, 21, 2.5);
    expect(comparison.monthlyCost).toBeGreaterThan(0);
    expect(comparison.deltaMonthlyCost).toBeLessThan(0);
  });

  it('computes daily kWh and eliminates standby completely on hard power-off', () => {
    const pcOn = makeDevice({
      type: 'pc',
      basePowerWatts: 100,
      dailyHours: 10,
      isOn: true,
    });
    expect(getDeviceDailyKwh(pcOn)).toBe(1);

    const pcStandby = makeDevice({
      type: 'pc',
      basePowerWatts: 100,
      dailyHours: 10,
      isOn: false,
      isHardPoweredOff: false,
    });
    // 3W * 14h / 1000 = 0.042 kWh
    expect(getDeviceDailyKwh(pcStandby)).toBe(0.042);

    const pcHardOff = makeDevice({
      type: 'pc',
      basePowerWatts: 100,
      dailyHours: 10,
      isOn: false,
      isHardPoweredOff: true,
    });
    expect(getDeviceDailyKwh(pcHardOff)).toBe(0);
  });

  it('calculates tiered tariff accurately below, at, and above 240 kWh with BTV + KDV + distribution', () => {
    const under = calculateTieredBill(150, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
    expect(under.tier1Kwh).toBe(150);
    expect(under.tier2Kwh).toBe(0);
    expect(under.tier2EnergyCost).toBe(0);
    expect(under.btvCost).toBe(Number((under.tier1EnergyCost * TURKEY_TARIFF.BTV_RATE).toFixed(2)));
    const expectedTaxBase = under.tier1EnergyCost + under.distributionCost + under.btvCost;
    expect(under.kdvCost).toBe(Number((expectedTaxBase * TURKEY_TARIFF.KDV_RATE).toFixed(2)));
    expect(under.totalBill).toBe(Number((expectedTaxBase + under.kdvCost).toFixed(2)));

    const boundary = calculateTieredBill(240, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
    expect(boundary.tier1Kwh).toBe(240);
    expect(boundary.tier2Kwh).toBe(0);

    const over = calculateTieredBill(340, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
    expect(over.tier1Kwh).toBe(240);
    expect(over.tier2Kwh).toBe(100);
    expect(over.tier2EnergyCost).toBeGreaterThan(0);
    expect(over.effectiveUnitPrice).toBeGreaterThan(under.effectiveUnitPrice);
  });

  it('guards against zero devices, negative numbers, NaN, and Infinity', () => {
    const emptySnapshot = computeSnapshotMetrics([], 2.5);
    expect(emptySnapshot.totalWatts).toBe(0);
    expect(emptySnapshot.dailyKwh).toBe(0);
    expect(emptySnapshot.bill.totalBill).toBe(0);

    const zeroCarbon = calculateCarbonFootprint(0);
    expect(zeroCarbon.monthlyCo2Kg).toBe(0);
    expect(zeroCarbon.treesEquivalent).toBe(0);

    const brokenDevice = makeDevice({
      basePowerWatts: Number.NaN,
      dailyHours: Number.POSITIVE_INFINITY,
    });
    expect(getDeviceEffectiveWatts(brokenDevice, Number.NaN)).toBe(0);
    expect(getDeviceDailyKwh(brokenDevice)).toBe(0);

    const negativeBill = calculateTieredBill(-50, Number.NaN);
    expect(negativeBill.totalBill).toBe(0);
    expect(negativeBill.monthlyKwh).toBe(0);
    expect(Number.isFinite(negativeBill.effectiveUnitPrice)).toBe(true);
  });

  it('computes Eco Mode before/after savings consistently', () => {
    const ecoResult = calculateEcoComparison(INITIAL_DEVICES, TURKEY_TARIFF.DEFAULT_UNIT_PRICE);
    expect(ecoResult.actions.length).toBeGreaterThan(0);
    expect(ecoResult.before.totalWatts).toBeGreaterThan(ecoResult.after.totalWatts);
    expect(ecoResult.before.bill.totalBill).toBeGreaterThan(ecoResult.after.bill.totalBill);
    expect(ecoResult.savedMonthlyTry).toBeGreaterThan(0);
    expect(ecoResult.savedMonthlyKwh).toBeGreaterThan(0);
    expect(ecoResult.savedCo2Kg).toBeGreaterThan(0);
  });

  it('formats Turkish numbers, currency, and open durations properly', () => {
    expect(formatTurkishNumber(1234.5, 2)).toBe('1.234,50');
    expect(formatTurkishCurrency(950.5, 2)).toBe('950,50 ₺');
    expect(formatOpenDuration(90, false, 0)).toBe('Şu an kapalı');
    expect(formatOpenDuration(0, true, 12)).toBe("12 sn'dir açık");
    expect(formatOpenDuration(120, true, 0)).toBe('2 saattir açık');
    expect(formatOpenDuration(135, true, 0)).toBe("2 sa 15 dk'dır açık");
  });
});
