import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { SmartHomeProvider, useSmartHome } from './SmartHomeContext';

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <SmartHomeProvider>{children}</SmartHomeProvider>
);

describe('SmartHomeContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles a device, updates total watts, and records impact history', () => {
    const { result } = renderHook(() => useSmartHome(), { wrapper });

    const initialWatts = result.current.liveTotalWatts;
    const salonAc = result.current.devices.find((d) => d.id === 'dev-salon-ac');
    expect(salonAc?.isOn).toBe(true);

    act(() => {
      result.current.toggleDevice('dev-salon-ac');
    });

    const updatedAc = result.current.devices.find((d) => d.id === 'dev-salon-ac');
    expect(updatedAc?.isOn).toBe(false);
    expect(result.current.liveTotalWatts).toBeLessThan(initialWatts);
    expect(result.current.lastImpact?.deltaWatts).toBeLessThan(0);
    expect(result.current.impactHistory).toHaveLength(1);
  });

  it('cuts standby power to 0 W on hard power-off', () => {
    const { result } = renderHook(() => useSmartHome(), { wrapper });

    act(() => {
      result.current.toggleDevice('dev-salon-tv');
    });
    const wattsAfterSoftOff = result.current.liveTotalWatts;

    act(() => {
      result.current.powerOffDeviceCompletely('dev-salon-tv');
    });

    const tv = result.current.devices.find((d) => d.id === 'dev-salon-tv');
    expect(tv?.isHardPoweredOff).toBe(true);
    expect(tv?.isOn).toBe(false);
    expect(result.current.liveTotalWatts).toBe(wattsAfterSoftOff - 3);
  });

  it('activates Eco Mode and restores previous device states when turned off', () => {
    const { result } = renderHook(() => useSmartHome(), { wrapper });

    const beforeBill = result.current.estimatedMonthlyBill;
    const beforeWatts = result.current.liveTotalWatts;

    act(() => {
      result.current.toggleEcoMode();
    });

    expect(result.current.ecoMode).toBe(true);
    expect(result.current.ecoSummary).not.toBeNull();
    expect(result.current.estimatedMonthlyBill).toBeLessThan(beforeBill);
    expect(result.current.liveTotalWatts).toBeLessThan(beforeWatts);

    act(() => {
      result.current.toggleEcoMode();
    });

    expect(result.current.ecoMode).toBe(false);
    expect(result.current.ecoSummary).toBeNull();
    expect(result.current.estimatedMonthlyBill).toBe(beforeBill);
  });

  it('adds a custom device and updates metrics and impact history', () => {
    const { result } = renderHook(() => useSmartHome(), { wrapper });
    const countBefore = result.current.devices.length;
    const wattsBefore = result.current.liveTotalWatts;

    act(() => {
      result.current.addDevice({
        name: 'Balkon Isıtıcı',
        room: 'Salon',
        type: 'appliance',
        basePowerWatts: 1000,
        dailyHours: 2,
        isOn: true,
      });
    });

    expect(result.current.devices).toHaveLength(countBefore + 1);
    expect(result.current.liveTotalWatts).toBe(wattsBefore + 1000);
    expect(result.current.lastImpact?.actionLabel).toContain('Balkon Isıtıcı');
  });

  it('persists theme preference in localStorage', () => {
    const { result } = renderHook(() => useSmartHome(), { wrapper });
    expect(result.current.theme).toBe('light');

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe('dark');
    expect(window.localStorage.getItem('nestora_theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
